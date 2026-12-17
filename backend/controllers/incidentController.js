const Incident = require('../models/Incident');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../services/notificationService');
const { getPagination, formatPagination } = require('../utils/pagination');

function assertIncidentAccess(incident, user) {
  if (!incident) {
    throw new AppError('Incident not found.', 404);
  }
  const ownerId = incident.ownerId?._id ? incident.ownerId._id.toString() : incident.ownerId.toString();
  if (user.role !== 'admin' && ownerId !== user._id.toString()) {
    throw new AppError('Forbidden: you do not have access to this incident.', 403);
  }
}

/**
 * GET /api/incidents
 */
const getIncidents = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 10, 100);
  const filter = {};

  if (req.user.role !== 'admin' || req.query.scope === 'mine') {
    filter.ownerId = req.user._id;
  }

  if (req.query.status && ['Open', 'Investigating', 'Resolved'].includes(req.query.status)) {
    filter.status = req.query.status;
  }

  if (req.query.severity && ['Critical', 'High', 'Medium', 'Low'].includes(req.query.severity)) {
    filter.severity = req.query.severity;
  }

  if (req.query.search && String(req.query.search).trim()) {
    const escaped = String(req.query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ title: regex }, { description: regex }, { errorDetails: regex }];
  }

  const [incidents, total] = await Promise.all([
    Incident.find(filter)
      .populate('serviceId', 'name url currentStatus')
      .populate('ownerId', 'name email')
      .populate('assignedTo', 'name email role')
      .sort({ detectedAt: -1 })
      .skip(skip)
      .limit(limit),
    Incident.countDocuments(filter)
  ]);

  res.status(200).json({
    success: true,
    incidents,
    pagination: formatPagination(total, page, limit)
  });
});

/**
 * GET /api/incidents/:id
 */
const getIncidentById = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id)
    .populate('serviceId', 'name url currentStatus expectedStatus monitoringInterval')
    .populate('ownerId', 'name email')
    .populate('assignedTo', 'name email role');

  assertIncidentAccess(incident, req.user);

  res.status(200).json({
    success: true,
    incident
  });
});

/**
 * PUT /api/incidents/:id/status (Admin only)
 */
const updateIncidentStatus = asyncHandler(async (req, res) => {
  const { status, severity, resolutionNote } = req.body;
  const incident = await Incident.findById(req.params.id).populate('serviceId', 'name');

  if (!incident) {
    throw new AppError('Incident not found.', 404);
  }

  if (status !== undefined) {
    if (!['Open', 'Investigating', 'Resolved'].includes(status)) {
      throw new AppError('Invalid incident status. Must be Open, Investigating, or Resolved.', 400);
    }

    const previousStatus = incident.status;
    incident.status = status;

    if (status === 'Resolved') {
      incident.resolvedAt = new Date();
    } else if (previousStatus === 'Resolved') {
      incident.resolvedAt = null;
    }
  }

  if (severity !== undefined) {
    if (!['Critical', 'High', 'Medium', 'Low'].includes(severity)) {
      throw new AppError('Invalid severity level.', 400);
    }
    incident.severity = severity;
  }

  if (resolutionNote && String(resolutionNote).trim()) {
    incident.description = `${incident.description}\n\n[Admin Note by ${req.user.name}]: ${String(resolutionNote).trim()}`;
  }

  await incident.save();

  if (status === 'Resolved') {
    const serviceName = incident.serviceId?.name || 'Monitored service';
    await createNotification({
      userId: incident.ownerId,
      title: `Incident Resolved: ${serviceName}`,
      message: `Administrator ${req.user.name} marked incident "${incident.title}" as Resolved.`,
      type: 'resolved',
      serviceId: incident.serviceId?._id || incident.serviceId,
      incidentId: incident._id
    });
  }

  const updated = await Incident.findById(incident._id)
    .populate('serviceId', 'name url currentStatus')
    .populate('ownerId', 'name email')
    .populate('assignedTo', 'name email role');

  res.status(200).json({
    success: true,
    incident: updated
  });
});

/**
 * PUT /api/incidents/:id/assign (Admin only)
 */
const assignIncident = asyncHandler(async (req, res) => {
  const { assignedTo } = req.body;
  const incident = await Incident.findById(req.params.id);

  if (!incident) {
    throw new AppError('Incident not found.', 404);
  }

  if (!assignedTo) {
    incident.assignedTo = null;
  } else {
    const assignee = await User.findById(assignedTo);
    if (!assignee || assignee.role !== 'admin') {
      throw new AppError('Incidents can only be assigned to a valid administrator account.', 400);
    }
    incident.assignedTo = assignee._id;
  }

  await incident.save();

  const updated = await Incident.findById(incident._id)
    .populate('serviceId', 'name url currentStatus')
    .populate('ownerId', 'name email')
    .populate('assignedTo', 'name email role');

  res.status(200).json({
    success: true,
    incident: updated
  });
});

module.exports = {
  getIncidents,
  getIncidentById,
  updateIncidentStatus,
  assignIncident
};
