const logger = require('../utils/logger');

const registerNotificationHandlers = (io, socket) => {
  // Client confirms it received a notification
  socket.on('notification:ack', (notificationId) => {
    logger.debug(`Notification ACK from ${socket.user.name}: ${notificationId}`);
  });
};

module.exports = { registerNotificationHandlers };
