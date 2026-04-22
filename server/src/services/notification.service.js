const Notification = require('../models/Notification');
const logger = require('../utils/logger');

let io; // Socket.io instance

const setIO = (socketIO) => { io = socketIO; };

const createNotification = async ({ userId, type, title, body, link, metadata }) => {
  try {
    const notification = await Notification.create({ userId, type, title, body, link, metadata });

    // Emit real-time notification
    if (io) {
      io.to(`user:${userId}`).emit('notification:new', notification);
    }
    return notification;
  } catch (err) {
    logger.error('Failed to create notification:', err);
  }
};

const getNotifications = async (userId, page = 1, limit = 20) => {
  const skip = (page - 1) * limit;
  const [notifications, total] = await Promise.all([
    Notification.find({ userId }).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments({ userId }),
  ]);
  const unread = await Notification.countDocuments({ userId, isRead: false });
  return { notifications, total, unread, page, pages: Math.ceil(total / limit) };
};

const markAllRead = async (userId) => {
  await Notification.updateMany({ userId, isRead: false }, { isRead: true });
};

const markOneRead = async (notificationId, userId) => {
  return Notification.findOneAndUpdate(
    { _id: notificationId, userId },
    { isRead: true },
    { new: true }
  );
};

module.exports = { setIO, createNotification, getNotifications, markAllRead, markOneRead };
