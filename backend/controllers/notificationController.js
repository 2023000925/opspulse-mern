const Notification = require('../models/Notification');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { getPagination, formatPagination } = require('../utils/pagination');

/**
 * GET /api/notifications
 */
const getNotifications = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 20, 100);
  const filter = { userId: req.user._id };

  if (req.query.unreadOnly === 'true') {
    filter.isRead = false;
  }

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ userId: req.user._id, isRead: false })
  ]);

  res.status(200).json({
    success: true,
    notifications,
    unreadCount,
    pagination: formatPagination(total, page, limit)
  });
});

/**
 * PUT /api/notifications/:id/read
 */
const markAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findById(req.params.id);
  if (!notification) {
    throw new AppError('Notification not found.', 404);
  }

  if (notification.userId.toString() !== req.user._id.toString()) {
    throw new AppError('Forbidden: you cannot modify another user\'s notification.', 403);
  }

  notification.isRead = true;
  await notification.save();

  res.status(200).json({
    success: true,
    notification
  });
});

/**
 * PUT /api/notifications/read-all
 */
const markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ userId: req.user._id, isRead: false }, { isRead: true });

  res.status(200).json({
    success: true,
    message: 'All notifications marked as read.'
  });
});

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead
};
