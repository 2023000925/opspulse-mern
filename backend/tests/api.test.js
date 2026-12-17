process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-opspulse';
process.env.MAX_SERVICES_PER_USER = '3';

const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

// Mock DNS lookup inside ssrfGuard so API tests don't require external DNS connectivity
jest.mock('dns', () => ({
  promises: {
    lookup: jest.fn(async (hostname) => {
      if (hostname === 'internal-resolved.example') {
        return [{ address: '192.168.1.50', family: 4 }];
      }
      return [{ address: '93.184.216.34', family: 4 }];
    })
  }
}));

const app = require('../app');
const User = require('../models/User');
const Service = require('../models/Service');
const MonitoringLog = require('../models/MonitoringLog');
const Incident = require('../models/Incident');
const Notification = require('../models/Notification');

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
}, 60000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Service.deleteMany({}),
    MonitoringLog.deleteMany({}),
    Incident.deleteMany({}),
    Notification.deleteMany({})
  ]);
});

async function createUserAndLogin({ name, email, password = 'Password123!', role = 'user' }) {
  const user = await User.create({ name, email, password, role });
  const res = await request(app).post('/api/auth/login').send({ email, password });
  return { user, token: res.body.token };
}

describe('OpsPulse API Integration Tests', () => {
  test('Authentication: register, role escalation prevention, login, and /me', async () => {
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Student User',
      email: 'student@example.com',
      password: 'Password123!',
      role: 'admin' // Should be ignored!
    });

    expect(regRes.status).toBe(201);
    expect(regRes.body.success).toBe(true);
    expect(regRes.body.token).toBeDefined();
    expect(regRes.body.user.role).toBe('user');

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'student@example.com',
      password: 'WrongPassword!'
    });
    expect(badLogin.status).toBe(401);

    const meNoAuth = await request(app).get('/api/auth/me');
    expect(meNoAuth.status).toBe(401);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${regRes.body.token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe('student@example.com');
  });

  test('Role permissions: normal users cannot access admin endpoints', async () => {
    const { token: userToken } = await createUserAndLogin({
      name: 'Regular User',
      email: 'regular@example.com',
      role: 'user'
    });
    const { token: adminToken } = await createUserAndLogin({
      name: 'Admin User',
      email: 'admin@example.com',
      role: 'admin'
    });

    const userDash = await request(app)
      .get('/api/dashboard/admin')
      .set('Authorization', `Bearer ${userToken}`);
    expect(userDash.status).toBe(403);

    const userList = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${userToken}`);
    expect(userList.status).toBe(403);

    const adminDash = await request(app)
      .get('/api/dashboard/admin')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminDash.status).toBe(200);
    expect(adminDash.body.summary).toBeDefined();
  });

  test('Services CRUD, SSRF rejection, max service limit, and ownership isolation', async () => {
    const { user: userA, token: tokenA } = await createUserAndLogin({
      name: 'User A',
      email: 'usera@example.com'
    });
    const { token: tokenB } = await createUserAndLogin({
      name: 'User B',
      email: 'userb@example.com'
    });

    // Reject SSRF targets
    const ssrfLocal = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: 'Local Probe', url: 'http://127.0.0.1:5000/api/health' });
    expect(ssrfLocal.status).toBe(400);

    const ssrfDns = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: 'Private DNS', url: 'https://internal-resolved.example/secret' });
    expect(ssrfDns.status).toBe(400);

    // Create valid service
    const createRes = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        name: 'User A Portal',
        url: 'https://example.com',
        description: 'Main portal',
        monitoringInterval: 60,
        expectedStatus: 200
      });
    expect(createRes.status).toBe(201);
    const serviceId = createRes.body.service._id;

    // Ownership restriction: User B cannot read, update, or delete User A's service
    const readB = await request(app)
      .get(`/api/services/${serviceId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(readB.status).toBe(403);

    const updateB = await request(app)
      .put(`/api/services/${serviceId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ name: 'Hijacked' });
    expect(updateB.status).toBe(403);

    const deleteB = await request(app)
      .delete(`/api/services/${serviceId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(deleteB.status).toBe(403);

    // User A can update their service
    const updateA = await request(app)
      .put(`/api/services/${serviceId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: 'User A Portal v2', monitoringInterval: 45 });
    expect(updateA.status).toBe(200);
    expect(updateA.body.service.name).toBe('User A Portal v2');

    // Enforce MAX_SERVICES_PER_USER=3
    await Service.create([
      { name: 'Svc 2', url: 'https://example.com/2', owner: userA._id },
      { name: 'Svc 3', url: 'https://example.com/3', owner: userA._id }
    ]);
    const limitRes = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: 'Svc 4', url: 'https://example.com/4' });
    expect(limitRes.status).toBe(400);
    expect(limitRes.body.message).toMatch(/limit reached/i);

    // User A deletes service
    const deleteA = await request(app)
      .delete(`/api/services/${serviceId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(deleteA.status).toBe(200);
  });

  test('Incidents & Notifications: admin assign/resolve, ownership isolation, mark read', async () => {
    const { user: userA, token: tokenA } = await createUserAndLogin({
      name: 'Alice',
      email: 'alice@example.com'
    });
    const { token: tokenB } = await createUserAndLogin({
      name: 'Bob',
      email: 'bob@example.com'
    });
    const { user: admin, token: adminToken } = await createUserAndLogin({
      name: 'Ops Admin',
      email: 'opsadmin@example.com',
      role: 'admin'
    });

    const svc = await Service.create({
      name: 'Checkout API',
      url: 'https://example.com/checkout',
      owner: userA._id,
      currentStatus: 'down'
    });

    const incident = await Incident.create({
      title: 'Checkout API is unreachable',
      description: 'Detected 503 error',
      serviceId: svc._id,
      ownerId: userA._id,
      severity: 'Critical',
      status: 'Open'
    });

    // User B cannot view User A's incident
    const incB = await request(app)
      .get(`/api/incidents/${incident._id}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(incB.status).toBe(403);

    // User A cannot resolve or assign incident (admin only)
    const userResolve = await request(app)
      .put(`/api/incidents/${incident._id}/status`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ status: 'Resolved' });
    expect(userResolve.status).toBe(403);

    // Admin assigns and resolves incident -> notification generated for User A
    const assignRes = await request(app)
      .put(`/api/incidents/${incident._id}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ assignedTo: admin._id });
    expect(assignRes.status).toBe(200);
    expect(assignRes.body.incident.assignedTo._id).toBe(admin._id.toString());

    const resolveRes = await request(app)
      .put(`/api/incidents/${incident._id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Resolved', resolutionNote: 'Upstream gateway restarted.' });
    expect(resolveRes.status).toBe(200);
    expect(resolveRes.body.incident.status).toBe('Resolved');
    expect(resolveRes.body.incident.resolvedAt).not.toBeNull();

    // User A checks notifications and marks as read
    const notifList = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(notifList.status).toBe(200);
    expect(notifList.body.unreadCount).toBe(1);
    const notifId = notifList.body.notifications[0]._id;

    // User B cannot mark User A's notification as read
    const readB = await request(app)
      .put(`/api/notifications/${notifId}/read`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(readB.status).toBe(403);

    const readA = await request(app)
      .put(`/api/notifications/${notifId}/read`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(readA.status).toBe(200);
    expect(readA.body.notification.isRead).toBe(true);
  });
});
