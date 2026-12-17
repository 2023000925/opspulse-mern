const Incident = require('../models/Incident');
const { createNotification, notifyAdmins } = require('./notificationService');

/**
 * Determines incident severity from the failure error details and HTTP status.
 */
function determineSeverity(errorDetails = '', httpStatusCode = null, failureCount = 1) {
  if (
    errorDetails.toLowerCase().includes('timed out') ||
    errorDetails.toLowerCase().includes('econnrefused') ||
    errorDetails.toLowerCase().includes('enotfound') ||
    (httpStatusCode !== null && httpStatusCode >= 500) ||
    failureCount >= 4
  ) {
    return 'Critical';
  }
  if (httpStatusCode !== null && httpStatusCode >= 400) {
    return 'High';
  }
  return 'Medium';
}

/**
 * Records a monitoring failure on a service and creates or updates an active incident
 * once consecutiveFailures reaches the configured threshold.
 */
async function handleServiceFailure(service, { errorDetails, httpStatusCode, failureThreshold = 2 }) {
  const activeIncident = await Incident.findOne({
    serviceId: service._id,
    status: { $in: ['Open', 'Investigating'] }
  });

  if (activeIncident) {
    activeIncident.failureCount += 1;
    activeIncident.errorDetails = errorDetails;
    if (activeIncident.failureCount >= 4 && activeIncident.severity !== 'Critical') {
      activeIncident.severity = 'Critical';
    }
    await activeIncident.save();
    return { incident: activeIncident, created: false };
  }

  if (service.consecutiveFailures < failureThreshold) {
    return { incident: null, created: false };
  }

  const severity = determineSeverity(errorDetails, httpStatusCode, service.consecutiveFailures);
  const title = `${service.name} is unreachable (${httpStatusCode ? `HTTP ${httpStatusCode}` : 'Connection Error'})`;
  const description = `Automated check detected ${service.consecutiveFailures} consecutive failure(s) for ${service.url}. Latest error: ${errorDetails}`;

  const incident = await Incident.create({
    title,
    description,
    serviceId: service._id,
    ownerId: service.owner,
    severity,
    status: 'Open',
    errorDetails,
    failureCount: service.consecutiveFailures,
    detectedAt: new Date()
  });

  await createNotification({
    userId: service.owner,
    title: severity === 'Critical' ? `Critical Incident: ${service.name}` : `Service Down: ${service.name}`,
    message: `${service.name} (${service.url}) failed ${service.consecutiveFailures} consecutive checks. ${errorDetails}`,
    type: severity === 'Critical' ? 'critical' : 'down',
    serviceId: service._id,
    incidentId: incident._id
  });

  if (severity === 'Critical') {
    await notifyAdmins({
      excludeUserId: service.owner,
      title: `Critical Incident: ${service.name}`,
      message: `A critical incident was opened for ${service.name} (${service.url}): ${errorDetails}`,
      type: 'critical',
      serviceId: service._id,
      incidentId: incident._id
    });
  }

  return { incident, created: true };
}

/**
 * Automatically resolves any active incident when a monitored service recovers,
 * and sends a recovery notification to the service owner.
 */
async function handleServiceRecovery(service, previousStatus) {
  const activeIncident = await Incident.findOne({
    serviceId: service._id,
    status: { $in: ['Open', 'Investigating'] }
  });

  if (activeIncident) {
    activeIncident.status = 'Resolved';
    activeIncident.resolvedAt = new Date();
    activeIncident.description = `${activeIncident.description}\n\n[Auto-Recovered] Service returned expected HTTP ${service.expectedStatus} at ${activeIncident.resolvedAt.toISOString()}.`;
    await activeIncident.save();

    await createNotification({
      userId: service.owner,
      title: `Service Recovered: ${service.name}`,
      message: `${service.name} is back operational (HTTP ${service.expectedStatus}). Incident automatically resolved.`,
      type: 'recovery',
      serviceId: service._id,
      incidentId: activeIncident._id
    });

    return activeIncident;
  }

  if (previousStatus === 'down' || previousStatus === 'degraded') {
    await createNotification({
      userId: service.owner,
      title: `Service Recovered: ${service.name}`,
      message: `${service.name} is back operational (HTTP ${service.expectedStatus}).`,
      type: 'recovery',
      serviceId: service._id
    });
  }

  return null;
}

module.exports = {
  determineSeverity,
  handleServiceFailure,
  handleServiceRecovery
};
