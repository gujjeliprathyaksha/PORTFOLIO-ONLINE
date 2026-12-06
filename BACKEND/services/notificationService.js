const Notification = require('../models/Notification');
const { ADMIN_ROOM, getIO } = require('../sockets');

async function emitUnreadCount() {
  const io = getIO();
  if (!io) return null;

  const count = await Notification.countDocuments({ isRead: false });
  io.to(ADMIN_ROOM).emit('notification:unreadCount', count);
  return count;
}

async function create({ type, title, body, link, entityId }) {
  const notification = await Notification.create({
    type,
    title,
    body,
    link,
    entityId,
  });

  const io = getIO();
  if (io) {
    io.to(ADMIN_ROOM).emit('notification:new', notification.toObject());
    await emitUnreadCount();
  }

  return notification;
}

module.exports = { create, emitUnreadCount };
