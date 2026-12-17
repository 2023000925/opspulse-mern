const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const config = {
  port: parseInt(process.env.PORT, 10) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/opspulse',
  jwtSecret: process.env.JWT_SECRET || (process.env.NODE_ENV === 'test' ? 'test-jwt-secret-key' : ''),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  monitorDefaultIntervalSeconds: parseInt(process.env.MONITOR_DEFAULT_INTERVAL_SECONDS, 10) || 60,
  monitorRequestTimeoutMs: parseInt(process.env.MONITOR_REQUEST_TIMEOUT_MS, 10) || 8000,
  incidentFailureThreshold: parseInt(process.env.INCIDENT_FAILURE_THRESHOLD, 10) || 2,
  maxServicesPerUser: parseInt(process.env.MAX_SERVICES_PER_USER, 10) || 20,
  enableMonitoringScheduler: process.env.ENABLE_MONITORING_SCHEDULER !== 'false',
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: parseInt(process.env.SMTP_PORT, 10) || 587,
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || ''
  }
};

module.exports = config;
