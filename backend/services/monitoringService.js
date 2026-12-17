const Service = require('../models/Service');
const MonitoringLog = require('../models/MonitoringLog');
const config = require('../config/env');
const { safeHttpRequest } = require('../utils/ssrfGuard');
const { handleServiceFailure, handleServiceRecovery } = require('./incidentService');

// Tracks currently executing checks to prevent overlapping checks for the same service
const activeChecks = new Set();

function isServiceChecking(serviceId) {
  return activeChecks.has(serviceId.toString());
}

/**
 * Executes a single availability & latency check against a monitored service,
 * stores a MonitoringLog, updates service health, and runs incident detection/recovery.
 */
async function checkService(serviceOrId, options = {}) {
  const service =
    typeof serviceOrId === 'string' || serviceOrId._bsontype === 'ObjectId'
      ? await Service.findById(serviceOrId)
      : serviceOrId;

  if (!service) {
    return null;
  }

  const key = service._id.toString();
  if (activeChecks.has(key)) {
    return { skipped: true, reason: 'Check already in progress for this service' };
  }

  activeChecks.add(key);

  const httpClient = options.httpClient || safeHttpRequest;
  const timeoutMs = options.timeoutMs || config.monitorRequestTimeoutMs;
  const failureThreshold = options.failureThreshold || config.incidentFailureThreshold;

  const startedAt = process.hrtime.bigint();
  let checkStatus = 'down';
  let httpStatusCode = null;
  let errorMessage = '';
  let responseTime = 0;

  try {
    const response = await httpClient(service.url, { timeoutMs });
    responseTime = Math.max(1, Math.round(Number(process.hrtime.bigint() - startedAt) / 1e6));
    httpStatusCode = response.statusCode;

    if (httpStatusCode === service.expectedStatus) {
      checkStatus = 'up';
    } else {
      errorMessage = `Unexpected HTTP status ${httpStatusCode} (expected ${service.expectedStatus})`;
    }
  } catch (err) {
    responseTime = Math.max(1, Math.round(Number(process.hrtime.bigint() - startedAt) / 1e6));
    errorMessage = err.message || 'Endpoint unreachable';
  }

  try {
    const now = new Date();
    const previousStatus = service.currentStatus;

    const log = await MonitoringLog.create({
      serviceId: service._id,
      status: checkStatus,
      httpStatusCode,
      responseTime,
      errorMessage,
      isDemo: false,
      checkedAt: now
    });

    service.lastCheckedAt = now;
    service.lastResponseTime = responseTime;
    service.lastStatusCode = httpStatusCode;
    service.lastError = errorMessage;

    let incidentResult = null;

    if (checkStatus === 'up') {
      service.currentStatus = 'operational';
      service.consecutiveFailures = 0;
      await service.save();
      incidentResult = await handleServiceRecovery(service, previousStatus);
    } else {
      service.consecutiveFailures += 1;
      service.currentStatus =
        service.consecutiveFailures >= failureThreshold ? 'down' : 'degraded';
      await service.save();
      incidentResult = await handleServiceFailure(service, {
        errorDetails: errorMessage,
        httpStatusCode,
        failureThreshold
      });
    }

    return {
      skipped: false,
      service,
      log,
      incidentResult
    };
  } finally {
    activeChecks.delete(key);
  }
}

/**
 * Finds all active services due for a check based on their monitoringInterval
 * and executes checks concurrently while avoiding overlapping checks.
 */
async function runDueChecks() {
  const now = Date.now();
  const activeServices = await Service.find({ isActive: true });

  const dueServices = activeServices.filter((svc) => {
    if (isServiceChecking(svc._id)) return false;
    if (!svc.lastCheckedAt) return true;
    const elapsedSeconds = (now - svc.lastCheckedAt.getTime()) / 1000;
    return elapsedSeconds >= svc.monitoringInterval;
  });

  if (dueServices.length === 0) {
    return [];
  }

  const results = await Promise.allSettled(dueServices.map((svc) => checkService(svc)));
  return results;
}

module.exports = {
  checkService,
  runDueChecks,
  isServiceChecking
};
