const Notification = require('../models/Notification');
const User = require('../models/User');
const { sendAlertEmail } = require('./emailService');

/**
 * Creates an in-app notification and optionally attempts SMTP delivery if configured.
 */
async function createNotification({ userId, title, message, type = 'info', serviceId = null, incidentId = null }) {
  const notification = await Notification.create({
    userId,
    title,
    message,
    type,
    serviceId,
    incidentId
  });

  // Attempt optional email notification only if SMTP is configured
  const user = await User.findById(userId).select('email').lean();
  if (user && user.email) {
    await sendAlertEmail({
      to: user.email,
      subject: `[OpsPulse] ${title}`,
      text: message
    });
  }

  return notification;
}

/**
 * Notifies all administrators (excluding an already-notified owner) for critical incidents.
 */
async function notifyAdmins({ excludeUserId, title, message, type = 'critical', serviceId = null, incidentId = null }) {
  const admins = await User.find({ role: 'admin' }).select('_id').lean();
  const targets = admins.filter((a) => !excludeUserId || a._id.toString() !== excludeUserId.toString());

  await Promise.all(
    targets.map((admin) =>
      createNotification({
        userId: admin._id,
        title,
        message,
        type,
        serviceId,
        incidentId
      })
    )
  );
}

module.exports = { createNotification, notifyAdmins };
