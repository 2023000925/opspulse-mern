const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const { connectDB, disconnectDB } = require('../config/db');
const config = require('../config/env');
const User = require('../models/User');
const Service = require('../models/Service');
const MonitoringLog = require('../models/MonitoringLog');
const Incident = require('../models/Incident');
const Notification = require('../models/Notification');

async function runSeed() {
  const adminName = process.env.SEED_ADMIN_NAME || 'OpsPulse Administrator';
  const adminEmail = process.env.SEED_ADMIN_EMAIL;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) {
    console.error(
      '[Seed] Missing SEED_ADMIN_EMAIL or SEED_ADMIN_PASSWORD in backend/.env. Refusing to seed without explicit environment credentials.'
    );
    process.exit(1);
  }

  const demoUserPassword = process.env.SEED_USER_PASSWORD;
  if (!demoUserPassword) {
    console.error(
      '[Seed] Missing SEED_USER_PASSWORD in backend/.env. Set SEED_USER_PASSWORD for sample user accounts.'
    );
    process.exit(1);
  }

  await connectDB(config.mongodbUri);
  console.log('[Seed] Connected to MongoDB.');

  // Upsert Admin account
  let admin = await User.findOne({ email: adminEmail.toLowerCase() });
  if (!admin) {
    admin = await User.create({
      name: adminName,
      email: adminEmail.toLowerCase(),
      password: adminPassword,
      role: 'admin'
    });
    console.log(`[Seed] Created admin account: ${admin.email}`);
  } else {
    console.log(`[Seed] Admin account already exists: ${admin.email}`);
  }

  // Create sample standard user accounts
  const sampleUsersInput = [
    { name: 'Aarav Sharma', email: 'aarav@opspulse.local' },
    { name: 'Maya Nair', email: 'maya@opspulse.local' }
  ];

  const users = [];
  for (const u of sampleUsersInput) {
    let existing = await User.findOne({ email: u.email });
    if (!existing) {
      existing = await User.create({
        name: u.name,
        email: u.email,
        password: demoUserPassword,
        role: 'user'
      });
      console.log(`[Seed] Created sample user: ${existing.email}`);
    }
    users.push(existing);
  }

  const [aarav, maya] = users;

  // Create sample monitored services using safe, publicly accessible test endpoints
  const existingServices = await Service.countDocuments();
  if (existingServices === 0) {
    const now = Date.now();
    const createdServices = await Service.insertMany([
      {
        name: 'Example Public Portal',
        url: 'https://example.com',
        description: 'Public reference homepage monitored for HTTP 200 availability.',
        owner: aarav._id,
        monitoringInterval: 60,
        expectedStatus: 200,
        currentStatus: 'operational',
        lastCheckedAt: new Date(now - 60 * 1000),
        lastResponseTime: 185,
        lastStatusCode: 200,
        isActive: true
      },
      {
        name: 'JSONPlaceholder API',
        url: 'https://jsonplaceholder.typicode.com/todos/1',
        description: 'Public REST API health probe for JSON endpoint latency.',
        owner: aarav._id,
        monitoringInterval: 60,
        expectedStatus: 200,
        currentStatus: 'operational',
        lastCheckedAt: new Date(now - 90 * 1000),
        lastResponseTime: 210,
        lastStatusCode: 200,
        isActive: true
      },
      {
        name: 'HTTPBin Health Endpoint',
        url: 'https://httpbin.org/status/200',
        description: 'Public HTTP probe endpoint returning status 200.',
        owner: maya._id,
        monitoringInterval: 120,
        expectedStatus: 200,
        currentStatus: 'operational',
        lastCheckedAt: new Date(now - 120 * 1000),
        lastResponseTime: 340,
        lastStatusCode: 200,
        isActive: true
      },
      {
        name: 'HTTPBin Simulated Outage (503)',
        url: 'https://httpbin.org/status/503',
        description: 'Public endpoint returning HTTP 503 to demonstrate automated incident creation.',
        owner: aarav._id,
        monitoringInterval: 120,
        expectedStatus: 200,
        currentStatus: 'down',
        consecutiveFailures: 3,
        lastCheckedAt: new Date(now - 45 * 1000),
        lastResponseTime: 295,
        lastStatusCode: 503,
        lastError: 'Unexpected HTTP status 503 (expected 200)',
        isActive: true
      }
    ]);

    // Insert clearly marked demonstration monitoring logs
    const demoLogs = [];
    for (let i = 5; i >= 1; i -= 1) {
      const ts = new Date(now - i * 3600 * 1000);
      demoLogs.push(
        {
          serviceId: createdServices[0]._id,
          status: 'up',
          httpStatusCode: 200,
          responseTime: 165 + i * 7,
          errorMessage: '',
          isDemo: true,
          checkedAt: ts
        },
        {
          serviceId: createdServices[1]._id,
          status: 'up',
          httpStatusCode: 200,
          responseTime: 195 + i * 9,
          errorMessage: '',
          isDemo: true,
          checkedAt: ts
        },
        {
          serviceId: createdServices[2]._id,
          status: 'up',
          httpStatusCode: 200,
          responseTime: 310 + i * 12,
          errorMessage: '',
          isDemo: true,
          checkedAt: ts
        },
        {
          serviceId: createdServices[3]._id,
          status: 'down',
          httpStatusCode: 503,
          responseTime: 280 + i * 8,
          errorMessage: '[Demonstration Data] Unexpected HTTP status 503 (expected 200)',
          isDemo: true,
          checkedAt: ts
        }
      );
    }
    await MonitoringLog.insertMany(demoLogs);

    const demoIncident = await Incident.create({
      title: '[Demonstration Data] HTTPBin Simulated Outage (503) is unreachable (HTTP 503)',
      description:
        'Demonstration incident created by seed script for the public HTTP 503 test endpoint.',
      serviceId: createdServices[3]._id,
      ownerId: aarav._id,
      severity: 'Critical',
      status: 'Open',
      errorDetails: 'Unexpected HTTP status 503 (expected 200)',
      failureCount: 3,
      isDemo: true,
      detectedAt: new Date(now - 3 * 3600 * 1000),
      assignedTo: admin._id
    });

    await Incident.create({
      title: '[Demonstration Data] Example Public Portal transient latency spike',
      description: 'Demonstration resolved incident to illustrate historical incident timeline.',
      serviceId: createdServices[0]._id,
      ownerId: aarav._id,
      severity: 'Medium',
      status: 'Resolved',
      errorDetails: 'Request timed out after 8000ms',
      failureCount: 2,
      isDemo: true,
      detectedAt: new Date(now - 24 * 3600 * 1000),
      resolvedAt: new Date(now - 23 * 3600 * 1000),
      assignedTo: admin._id
    });

    await Notification.insertMany([
      {
        userId: aarav._id,
        title: '[Demo] Critical Incident: HTTPBin Simulated Outage (503)',
        message:
          'Demonstration alert: HTTPBin Simulated Outage (503) returned unexpected HTTP status 503.',
        type: 'critical',
        serviceId: createdServices[3]._id,
        incidentId: demoIncident._id,
        isRead: false
      },
      {
        userId: admin._id,
        title: '[Demo] Incident Assigned',
        message: 'You are assigned to investigate HTTPBin Simulated Outage (503).',
        type: 'info',
        serviceId: createdServices[3]._id,
        incidentId: demoIncident._id,
        isRead: false
      }
    ]);

    console.log('[Seed] Created sample services, demonstration logs, incidents, and notifications.');
  } else {
    console.log('[Seed] Services collection already populated; skipping sample records.');
  }

  await disconnectDB();
  console.log('[Seed] Done.');
}

runSeed().catch(async (err) => {
  console.error('[Seed] Error:', err);
  await disconnectDB();
  process.exit(1);
});
