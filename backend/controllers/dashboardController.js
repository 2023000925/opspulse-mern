const User = require('../models/User');
const Service = require('../models/Service');
const MonitoringLog = require('../models/MonitoringLog');
const Incident = require('../models/Incident');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Shared MongoDB aggregation builder for both Admin (global) and User (scoped) dashboards.
 */
async function buildDashboardPayload({ ownerId = null }) {
  const serviceFilter = ownerId ? { owner: ownerId } : {};
  const incidentFilter = ownerId ? { ownerId } : {};

  const services = await Service.find(serviceFilter)
    .populate('owner', 'name email')
    .sort({ createdAt: -1 })
    .lean();

  const serviceIds = services.map((s) => s._id);

  const [
    totalUsers,
    openIncidentsCount,
    resolvedIncidentsCount,
    recentIncidents,
    severityAgg,
    incidentTrendAgg,
    logSummaryAgg,
    logTrendAgg,
    serviceAvailAgg
  ] = await Promise.all([
    ownerId ? Promise.resolve(1) : User.countDocuments(),
    Incident.countDocuments({ ...incidentFilter, status: { $in: ['Open', 'Investigating'] } }),
    Incident.countDocuments({ ...incidentFilter, status: 'Resolved' }),
    Incident.find(incidentFilter)
      .populate('serviceId', 'name url currentStatus')
      .populate('ownerId', 'name email')
      .populate('assignedTo', 'name email')
      .sort({ detectedAt: -1 })
      .limit(8),
    Incident.aggregate([
      { $match: incidentFilter },
      { $group: { _id: '$severity', count: { $sum: 1 } } }
    ]),
    Incident.aggregate([
      { $match: incidentFilter },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$detectedAt' } },
          total: { $sum: 1 },
          resolved: { $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] } },
          open: { $sum: { $cond: [{ $ne: ['$status', 'Resolved'] }, 1, 0] } }
        }
      },
      { $sort: { _id: 1 } },
      { $limit: 14 }
    ]),
    serviceIds.length > 0
      ? MonitoringLog.aggregate([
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
      : Promise.resolve([]),
    serviceIds.length > 0
      ? MonitoringLog.aggregate([
          { $match: { serviceId: { $in: serviceIds } } },
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m-%d %H:00', date: '$checkedAt' } },
              totalChecks: { $sum: 1 },
              upChecks: { $sum: { $cond: [{ $eq: ['$status', 'up'] }, 1, 0] } },
              avgResponseTime: { $avg: '$responseTime' },
              maxResponseTime: { $max: '$responseTime' }
            }
          },
          { $sort: { _id: 1 } },
          { $limit: 24 }
        ])
      : Promise.resolve([]),
    serviceIds.length > 0
      ? MonitoringLog.aggregate([
          { $match: { serviceId: { $in: serviceIds } } },
          {
            $group: {
              _id: '$serviceId',
              totalChecks: { $sum: 1 },
              upChecks: { $sum: { $cond: [{ $eq: ['$status', 'up'] }, 1, 0] } },
              avgResponseTime: { $avg: '$responseTime' }
            }
          }
        ])
      : Promise.resolve([])
  ]);

  const operationalServices = services.filter((s) => s.currentStatus === 'operational').length;
  const degradedServices = services.filter((s) => s.currentStatus === 'degraded').length;
  const downServices = services.filter((s) => s.currentStatus === 'down').length;

  const logSummary = logSummaryAgg[0] || { totalChecks: 0, upChecks: 0, avgResponseTime: null };
  const uptimePercentage =
    logSummary.totalChecks > 0
      ? Number(((logSummary.upChecks / logSummary.totalChecks) * 100).toFixed(2))
      : null;

  const severityOrder = ['Critical', 'High', 'Medium', 'Low'];
  const severityMap = new Map(severityAgg.map((item) => [item._id, item.count]));
  const incidentsBySeverity = severityOrder.map((severity) => ({
    severity,
    count: severityMap.get(severity) || 0
  }));

  const uptimeHistory = logTrendAgg.map((row) => ({
    time: row._id,
    uptimePercentage:
      row.totalChecks > 0 ? Number(((row.upChecks / row.totalChecks) * 100).toFixed(2)) : 0,
    totalChecks: row.totalChecks,
    upChecks: row.upChecks,
    downChecks: row.totalChecks - row.upChecks
  }));

  const responseTimeTrends = logTrendAgg.map((row) => ({
    time: row._id,
    avgResponseTime: row.avgResponseTime !== null ? Math.round(row.avgResponseTime) : 0,
    maxResponseTime: row.maxResponseTime !== null ? Math.round(row.maxResponseTime) : 0
  }));

  const incidentTrends = incidentTrendAgg.map((row) => ({
    date: row._id,
    total: row.total,
    open: row.open,
    resolved: row.resolved
  }));

  const availMap = new Map(serviceAvailAgg.map((row) => [row._id.toString(), row]));
  const serviceAvailability = services.slice(0, 10).map((svc) => {
    const stat = availMap.get(svc._id.toString());
    const uptime =
      stat && stat.totalChecks > 0
        ? Number(((stat.upChecks / stat.totalChecks) * 100).toFixed(2))
        : 0;
    return {
      serviceId: svc._id,
      name: svc.name,
      currentStatus: svc.currentStatus,
      uptimePercentage: uptime,
      avgResponseTime:
        stat && stat.avgResponseTime !== null ? Math.round(stat.avgResponseTime) : 0,
      totalChecks: stat ? stat.totalChecks : 0
    };
  });

  return {
    summary: {
      totalUsers,
      totalServices: services.length,
      operationalServices,
      degradedServices,
      downServices,
      openIncidents: openIncidentsCount,
      resolvedIncidents: resolvedIncidentsCount,
      totalChecks: logSummary.totalChecks,
      uptimePercentage,
      avgResponseTime:
        logSummary.avgResponseTime !== null ? Math.round(logSummary.avgResponseTime) : null
    },
    charts: {
      uptimeHistory,
      responseTimeTrends,
      incidentsBySeverity,
      incidentTrends,
      serviceAvailability
    },
    recentServices: services.slice(0, 8),
    recentIncidents
  };
}

/**
 * GET /api/dashboard/admin (Admin only)
 */
const getAdminDashboard = asyncHandler(async (_req, res) => {
  const data = await buildDashboardPayload({ ownerId: null });
  res.status(200).json({
    success: true,
    ...data
  });
});

/**
 * GET /api/dashboard/user
 */
const getUserDashboard = asyncHandler(async (req, res) => {
  const data = await buildDashboardPayload({ ownerId: req.user._id });
  res.status(200).json({
    success: true,
    ...data
  });
});

module.exports = {
  getAdminDashboard,
  getUserDashboard
};
