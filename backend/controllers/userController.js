const User = require('../models/User');
const Service = require('../models/Service');
const Incident = require('../models/Incident');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sanitizeUser } = require('./authController');
const { getPagination, formatPagination } = require('../utils/pagination');

/**
 * GET /api/users (Admin only)
 */
const getUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 15, 100);
  const filter = {};

  if (req.query.role && ['user', 'admin'].includes(req.query.role)) {
    filter.role = req.query.role;
  }

  if (req.query.search && String(req.query.search).trim()) {
    const escaped = String(req.query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const [users, total] = await Promise.all([
    User.find(filter).select('-password').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter)
  ]);

  const userIds = users.map((u) => u._id);
  const [serviceCounts, incidentCounts] = await Promise.all([
    Service.aggregate([
      { $match: { owner: { $in: userIds } } },
      { $group: { _id: '$owner', count: { $sum: 1 } } }
    ]),
    Incident.aggregate([
      { $match: { ownerId: { $in: userIds } } },
      { $group: { _id: '$ownerId', count: { $sum: 1 } } }
    ])
  ]);

  const svcMap = new Map(serviceCounts.map((r) => [r._id.toString(), r.count]));
  const incMap = new Map(incidentCounts.map((r) => [r._id.toString(), r.count]));

  const enrichedUsers = users.map((u) => ({
    ...u,
    serviceCount: svcMap.get(u._id.toString()) || 0,
    incidentCount: incMap.get(u._id.toString()) || 0
  }));

  res.status(200).json({
    success: true,
    users: enrichedUsers,
    pagination: formatPagination(total, page, limit)
  });
});

/**
 * PUT /api/users/:id/role (Admin only)
 */
const updateUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  if (!['user', 'admin'].includes(role)) {
    throw new AppError('Role must be either "user" or "admin".', 400);
  }

  if (req.params.id === req.user._id.toString() && role !== 'admin') {
    throw new AppError('You cannot demote your own administrator account.', 400);
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { role },
    { new: true, runValidators: true }
  ).select('-password');

  if (!user) {
    throw new AppError('User not found.', 404);
  }

  res.status(200).json({
    success: true,
    user: sanitizeUser(user)
  });
});

/**
 * GET /api/users/profile
 */
const getProfile = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: sanitizeUser(req.user)
  });
});

/**
 * PUT /api/users/profile
 */
const updateProfile = asyncHandler(async (req, res) => {
  const { name, email, currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  if (name !== undefined) {
    const trimmedName = String(name).trim();
    if (trimmedName.length < 2) {
      throw new AppError('Name must be at least 2 characters.', 400);
    }
    user.name = trimmedName;
  }

  if (email !== undefined) {
    const normalizedEmail = String(email).trim().toLowerCase();
    if (normalizedEmail !== user.email) {
      const exists = await User.findOne({ email: normalizedEmail, _id: { $ne: user._id } });
      if (exists) {
        throw new AppError('Email is already in use by another account.', 409);
      }
      user.email = normalizedEmail;
    }
  }

  if (newPassword) {
    if (!currentPassword) {
      throw new AppError('Current password is required to set a new password.', 400);
    }
    const matches = await user.comparePassword(String(currentPassword));
    if (!matches) {
      throw new AppError('Current password is incorrect.', 400);
    }
    if (String(newPassword).length < 8) {
      throw new AppError('New password must be at least 8 characters.', 400);
    }
    user.password = String(newPassword);
  }

  await user.save();

  res.status(200).json({
    success: true,
    user: sanitizeUser(user)
  });
});

module.exports = {
  getUsers,
  updateUserRole,
  getProfile,
  updateProfile
};
