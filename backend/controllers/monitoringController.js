const Service = require('../models/Service');
const MonitoringLog = require('../models/MonitoringLog');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { checkService } = require('../services/monitoringService');
const { assertServiceAccess } = require('./serviceController');
const { getPagination, formatPagination } = require('../utils/pagination');

/**
 * POST /api/monitoring/:serviceId/check
 * Triggers an immediate live HTTP/HTTPS check for a monitored service.
 */
const triggerCheck = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.serviceId);
  assertServiceAccess(service, req.user);

  const result = await checkService(service);
  if (!result) {
    throw new AppError('Service not found.', 404);
  }

  if (result.skipped) {
    return res.status(409).json({
      success: false,
      message: result.reason
    });
  }

  return res.status(200).json({
    success: true,
    service: result.service,
    log: result.log
  });
});

/**
 * GET /api/monitoring/:serviceId/history
 * Returns paginated monitoring logs and summary statistics for a service.
 */
const getServiceHistory = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.serviceId);
  assertServiceAccess(service, req.user);

  const { page, limit, skip } = getPagination(req.query, 20, 100);
  const filter = { serviceId: service._id };

  if (req.query.status && ['up', 'down'].includes(req.query.status)) {
    filter.status = req.query.status;
  }

  const [logs, total, aggStats] = await Promise.all([
    MonitoringLog.find(filter)
      .sort({ checkedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    MonitoringLog.countDocuments(filter),
    MonitoringLog.aggregate([
      { $match: { serviceId: service._id } },
      {
        $group: {
          _id: null,
          totalChecks: { $sum: 1 },
          upChecks: { $sum: { $cond: [{ $eq: ['$status', 'up'] }, 1, 0] } },
          avgResponseTime: { $avg: '$responseTime' },
          minResponseTime: { $min: '$responseTime' },
          maxResponseTime: { $max: '$responseTime' }
        }
      }
    ])
  ]);

  const stats = aggStats[0] || {
    totalChecks: 0,
    upChecks: 0,
    avgResponseTime: null,
    minResponseTime: null,
    maxResponseTime: null
  };

  res.status(200).json({
    success: true,
    service: {
      _id: service._id,
      name: service.name,
      url: service.url,
      currentStatus: service.currentStatus
    },
    summary: {
      totalChecks: stats.totalChecks,
      upChecks: stats.upChecks,
      downChecks: stats.totalChecks - stats.upChecks,
      uptimePercentage:
        stats.totalChecks > 0
          ? Number(((stats.upChecks / stats.totalChecks) * 100).toFixed(2))
          : null,
      avgResponseTime: stats.avgResponseTime !== null ? Math.round(stats.avgResponseTime) : null,
      minResponseTime: stats.minResponseTime,
      maxResponseTime: stats.maxResponseTime
    },
    logs,
    pagination: formatPagination(total, page, limit)
  });
});

/**
 * GET /api/monitoring/overview
 * Returns monitoring logs and aggregated metrics scoped to user or all (admin).
 */
const getOverview = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 20, 100);
  const serviceFilter = req.user.role === 'admin' ? {} : { owner: req.user._id };
  const services = await Service.find(serviceFilter).select('_id name url currentStatus').lean();
  const serviceIds = services.map((s) => s._id);

  if (serviceIds.length === 0) {
    return res.status(200).json({
      success: true,
      summary: {
        totalServices: 0,
        totalChecks: 0,
        uptimePercentage: null,
        avgResponseTime: null
      },
      logs: [],
      pagination: formatPagination(0, page, limit)
    });
  }

  const logFilter = { serviceId: { $in: serviceIds } };
  if (req.query.serviceId) {
    const allowed = serviceIds.some((id) => id.toString() === req.query.serviceId);
    if (!allowed) {
      throw new AppError('Forbidden: you do not have access to this service.', 403);
    }
    logFilter.serviceId = req.query.serviceId;
  }
  if (req.query.status && ['up', 'down'].includes(req.query.status)) {
    logFilter.status = req.query.status;
  }

  const [logs, total, agg] = await Promise.all([
    MonitoringLog.find(logFilter)
      .populate('serviceId', 'name url currentStatus')
      .sort({ checkedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    MonitoringLog.countDocuments(logFilter),
    MonitoringLog.aggregate([
      { $match: { serviceId: { $in: serviceIds } } },
      {
        $group: {
          _id: null,
          totalChecks: { $sum: 1 },
          upChecks: { $sum: { $cond: [{ $eq: ['$status', 'up'] }, 1, 0] } },
          avgResponseTime: { $avg: '$responseTime' }
        }
      }
    ])
  ]);

  const row = agg[0] || { totalChecks: 0, upChecks: 0, avgResponseTime: null };

  return res.status(200).json({
    success: true,
    summary: {
      totalServices: services.length,
      totalChecks: row.totalChecks,
      uptimePercentage:
        row.totalChecks > 0 ? Number(((row.upChecks / row.totalChecks) * 100).toFixed(2)) : null,
      avgResponseTime: row.avgResponseTime !== null ? Math.round(row.avgResponseTime) : null
    },
    logs,
    pagination: formatPagination(total, page, limit)
  });
});

module.exports = {
  triggerCheck,
  getServiceHistory,
  getOverview
};
