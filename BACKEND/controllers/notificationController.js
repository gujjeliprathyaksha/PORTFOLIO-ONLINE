const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/response');
const notificationService = require('../services/notificationService');

async function listNotifications(req, res) {
  const { page, limit, isRead } = req.query;
  const filter = {};
  if (typeof isRead === 'boolean') filter.isRead = isRead;

  const [items, total] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Notification.countDocuments(filter),
  ]);
  return sendSuccess(res, {
    items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}

async function unreadCount(_req, res) {
  const count = await Notification.countDocuments({ isRead: false });
  return sendSuccess(res, { count });
}

async function markNotificationRead(req, res) {
  const notification = await Notification.findByIdAndUpdate(
    req.params.id,
    { $set: { isRead: true } },
    { new: true, runValidators: true },
  );
  if (!notification) {
    throw new ApiError(404, 'NOT_FOUND', 'Notification not found');
  }
  await notificationService.emitUnreadCount();
  return sendSuccess(res, notification);
}

async function markAllNotificationsRead(_req, res) {
  const result = await Notification.updateMany(
    { isRead: false },
    { $set: { isRead: true } },
  );
  await notificationService.emitUnreadCount();
  return sendSuccess(res, { modifiedCount: result.modifiedCount });
}

module.exports = {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  unreadCount,
};
