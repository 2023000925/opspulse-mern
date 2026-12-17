const Service = require('../models/Service');
const MonitoringLog = require('../models/MonitoringLog');
const Incident = require('../models/Incident');
const Notification = require('../models/Notification');
const config = require('../config/env');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { validateTargetUrl } = require('../utils/ssrfGuard');
const { getPagination, formatPagination } = require('../utils/pagination');

function assertServiceAccess(service, user) {
  if (!service) {
    throw new AppError('Service not found.', 404);
  }
  const ownerId = service.owner?._id ? service.owner._id.toString() : service.owner.toString();
  if (user.role !== 'admin' && ownerId !== user._id.toString()) {
    throw new AppError('Forbidden: you do not have access to this service.', 403);
  }
}

/**
 * POST /api/services
 */
const createService = asyncHandler(async (req, res) => {
  const { name, url, description, monitoringInterval, expectedStatus, isActive } = req.body;

  if (!name || !url) {
    throw new AppError('Service name and URL are required.', 400);
  }

  const currentCount = await Service.countDocuments({ owner: req.user._id });
  if (currentCount >= config.maxServicesPerUser) {
    throw new AppError(
      `Service limit reached. Maximum ${config.maxServicesPerUser} monitored services allowed per account.`,
      400
    );
  }

  await validateTargetUrl(url);

  const service = await Service.create({
    name: String(name).trim(),
    url: String(url).trim(),
    description: description ? String(description).trim() : '',
    owner: req.user._id,
    monitoringInterval:
      monitoringInterval !== undefined
        ? Number(monitoringInterval)
        : config.monitorDefaultIntervalSeconds,
    expectedStatus: expectedStatus !== undefined ? Number(expectedStatus) : 200,
    isActive: isActive !== undefined ? Boolean(isActive) : true
  });

  const populated = await Service.findById(service._id).populate('owner', 'name email role');

  res.status(201).json({
    success: true,
    service: populated
  });
});

/**
 * GET /api/services
 */
const getServices = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 10, 100);
  const filter = {};

  if (req.user.role !== 'admin' || req.query.scope === 'mine') {
    filter.owner = req.user._id;
  } else if (req.query.owner) {
    filter.owner = req.query.owner;
  }

  if (req.query.status && ['operational', 'degraded', 'down', 'unknown'].includes(req.query.status)) {
    filter.currentStatus = req.query.status;
  }

  if (req.query.isActive === 'true' || req.query.isActive === 'false') {
    filter.isActive = req.query.isActive === 'true';
  }

  if (req.query.search && String(req.query.search).trim()) {
    const escaped = String(req.query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ name: regex }, { url: regex }, { description: regex }];
  }

  const [services, total] = await Promise.all([
    Service.find(filter)
      .populate('owner', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Service.countDocuments(filter)
  ]);

  res.status(200).json({
    success: true,
    services,
    pagination: formatPagination(total, page, limit)
  });
});

/**
 * GET /api/services/:id
 */
const getServiceById = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id).populate('owner', 'name email role');
  assertServiceAccess(service, req.user);

  const [logStats, openIncident] = await Promise.all([
    MonitoringLog.aggregate([
      { $match: { serviceId: service._id } },
      {
        $group: {
          _id: null,
          totalChecks: { $sum: 1 },
          upChecks: { $sum: { $cond: [{ $eq: ['$status', 'up'] }, 1, 0] } },
          avgResponseTime: { $avg: '$responseTime' }
        }
      }
    ]),
    Incident.findOne({
      serviceId: service._id,
      status: { $in: ['Open', 'Investigating'] }
    })
      .select('title severity status detectedAt failureCount')
      .lean()
  ]);

  const statsRow = logStats[0] || { totalChecks: 0, upChecks: 0, avgResponseTime: null };
  const uptimePercentage =
    statsRow.totalChecks > 0
      ? Number(((statsRow.upChecks / statsRow.totalChecks) * 100).toFixed(2))
      : null;

  res.status(200).json({
    success: true,
    service,
    metrics: {
      totalChecks: statsRow.totalChecks,
      upChecks: statsRow.upChecks,
      downChecks: statsRow.totalChecks - statsRow.upChecks,
      uptimePercentage,
      avgResponseTime:
        statsRow.avgResponseTime !== null ? Math.round(statsRow.avgResponseTime) : null
    },
    activeIncident: openIncident || null
  });
});

/**
 * PUT /api/services/:id
 */
const updateService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  assertServiceAccess(service, req.user);

  const { name, url, description, monitoringInterval, expectedStatus, isActive } = req.body;

  if (url !== undefined && String(url).trim() !== service.url) {
    await validateTargetUrl(url);
    service.url = String(url).trim();
  }

  if (name !== undefined) service.name = String(name).trim();
  if (description !== undefined) service.description = String(description).trim();
  if (monitoringInterval !== undefined) service.monitoringInterval = Number(monitoringInterval);
  if (expectedStatus !== undefined) service.expectedStatus = Number(expectedStatus);
  if (isActive !== undefined) service.isActive = Boolean(isActive);

  await service.save();
  const populated = await Service.findById(service._id).populate('owner', 'name email role');

  res.status(200).json({
    success: true,
    service: populated
  });
});

/**
 * DELETE /api/services/:id
 */
const deleteService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  assertServiceAccess(service, req.user);

  await Promise.all([
    MonitoringLog.deleteMany({ serviceId: service._id }),
    Incident.deleteMany({ serviceId: service._id }),
    Notification.deleteMany({ serviceId: service._id }),
    Service.deleteOne({ _id: service._id })
  ]);

  res.status(200).json({
    success: true,
    message: 'Service and associated monitoring records deleted successfully.'
  });
});

module.exports = {
  createService,
  getServices,
  getServiceById,
  updateService,
  deleteService,
  assertServiceAccess
};
