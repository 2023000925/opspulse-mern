const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const User = require('../models/User');
const Service = require('../models/Service');
const MonitoringLog = require('../models/MonitoringLog');
const Incident = require('../models/Incident');
const Notification = require('../models/Notification');
const { checkService, isServiceChecking } = require('../services/monitoringService');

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

describe('Monitoring Engine & Incident Lifecycle Tests', () => {
  test('records successful check, updates service status, and measures response time', async () => {
    const owner = await User.create({
      name: 'Owner One',
      email: 'owner1@test.com',
      password: 'Password123!'
    });

    const service = await Service.create({
      name: 'Healthy API',
      url: 'https://example.com',
      owner: owner._id,
      expectedStatus: 200
    });

    const mockHttpOk = async () => ({ statusCode: 200 });
    const result = await checkService(service, { httpClient: mockHttpOk, failureThreshold: 2 });

    expect(result.skipped).toBe(false);
    expect(result.log.status).toBe('up');
    expect(result.log.httpStatusCode).toBe(200);
    expect(result.log.responseTime).toBeGreaterThanOrEqual(1);

    const refreshed = await Service.findById(service._id);
    expect(refreshed.currentStatus).toBe('operational');
    expect(refreshed.consecutiveFailures).toBe(0);
  });

  test('detects timeouts, creates incident after threshold, prevents duplicate open incidents, and auto-recovers', async () => {
    const owner = await User.create({
      name: 'Owner Two',
      email: 'owner2@test.com',
      password: 'Password123!'
    });

    const service = await Service.create({
      name: 'Flaky API',
      url: 'https://example.com/api',
      owner: owner._id,
      expectedStatus: 200
    });

    const mockTimeout = async () => {
      throw new Error('Request timed out after 8000ms');
    };

    // Failure 1 (below threshold 2 -> degraded, no incident yet)
    await checkService(service, { httpClient: mockTimeout, failureThreshold: 2 });
    let refreshed = await Service.findById(service._id);
    expect(refreshed.currentStatus).toBe('degraded');
    expect(refreshed.consecutiveFailures).toBe(1);
    expect(await Incident.countDocuments({ serviceId: service._id })).toBe(0);

    // Failure 2 (reaches threshold 2 -> down + incident created + notification sent)
    await checkService(refreshed, { httpClient: mockTimeout, failureThreshold: 2 });
    refreshed = await Service.findById(service._id);
    expect(refreshed.currentStatus).toBe('down');
    expect(refreshed.consecutiveFailures).toBe(2);

    let incidents = await Incident.find({ serviceId: service._id });
    expect(incidents).toHaveLength(1);
    expect(incidents[0].status).toBe('Open');
    expect(incidents[0].severity).toBe('Critical');
    expect(incidents[0].failureCount).toBe(2);

    // Failure 3 (must NOT create a duplicate open incident, must update existing)
    await checkService(refreshed, { httpClient: mockTimeout, failureThreshold: 2 });
    incidents = await Incident.find({ serviceId: service._id });
    expect(incidents).toHaveLength(1);
    expect(incidents[0].failureCount).toBe(3);

    // Recovery check -> auto-resolves incident & creates recovery notification
    const mockOk = async () => ({ statusCode: 200 });
    await checkService(refreshed, { httpClient: mockOk, failureThreshold: 2 });
    refreshed = await Service.findById(service._id);
    expect(refreshed.currentStatus).toBe('operational');
    expect(refreshed.consecutiveFailures).toBe(0);

    const resolvedIncident = await Incident.findById(incidents[0]._id);
    expect(resolvedIncident.status).toBe('Resolved');
    expect(resolvedIncident.resolvedAt).not.toBeNull();

    const notifications = await Notification.find({ userId: owner._id });
    expect(notifications.some((n) => n.type === 'critical')).toBe(true);
    expect(notifications.some((n) => n.type === 'recovery')).toBe(true);

    // If a resolved service fails again after recovery, a NEW incident is created
    await checkService(refreshed, { httpClient: mockTimeout, failureThreshold: 2 });
    refreshed = await Service.findById(service._id);
    await checkService(refreshed, { httpClient: mockTimeout, failureThreshold: 2 });

    const allIncidents = await Incident.find({ serviceId: service._id });
    expect(allIncidents).toHaveLength(2);
  });

  test('detects unexpected HTTP status codes and prevents overlapping checks', async () => {
    const owner = await User.create({
      name: 'Owner Three',
      email: 'owner3@test.com',
      password: 'Password123!'
    });

    const service = await Service.create({
      name: 'Status Check API',
      url: 'https://example.com/status',
      owner: owner._id,
      expectedStatus: 200
    });

    let releaseCheck;
    const slowClient = () =>
      new Promise((resolve) => {
        releaseCheck = () => resolve({ statusCode: 503 });
      });

    const firstPromise = checkService(service, { httpClient: slowClient, failureThreshold: 1 });
    expect(isServiceChecking(service._id)).toBe(true);

    // Overlapping check should be skipped immediately
    const overlapping = await checkService(service, { httpClient: slowClient, failureThreshold: 1 });
    expect(overlapping.skipped).toBe(true);

    releaseCheck();
    const firstResult = await firstPromise;
    expect(firstResult.skipped).toBe(false);
    expect(firstResult.log.status).toBe('down');
    expect(firstResult.log.httpStatusCode).toBe(503);
    expect(firstResult.log.errorMessage).toMatch(/Unexpected HTTP status 503/i);
    expect(isServiceChecking(service._id)).toBe(false);
  });
});
