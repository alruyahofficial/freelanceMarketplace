const Message = require('../models/Message');
const Conversation = require('../models/Conversation');
const { createNotification } = require('../services/notification.service');
const logger = require('../utils/logger');

const registerChatHandlers = (io, socket) => {
  const userId = socket.user._id.toString();

  // Join a conversation room
  socket.on('conversation:join', async (conversationId) => {
    try {
      const conversation = await Conversation.findById(conversationId);
      if (!conversation) return socket.emit('error', { message: 'Conversation not found' });

      const isParticipant = conversation.participants.map(String).includes(userId);
      if (!isParticipant) return socket.emit('error', { message: 'Unauthorized' });

      socket.join(`conv:${conversationId}`);
      socket.emit('conversation:joined', conversationId);
    } catch (err) {
      logger.error('conversation:join error', err);
    }
  });

  // Leave conversation room
  socket.on('conversation:leave', (conversationId) => {
    socket.leave(`conv:${conversationId}`);
  });

  // Send a message
  socket.on('message:send', async ({ conversationId, type = 'text', text, fileUrl, fileName, fileSize }) => {
    try {
      const conversation = await Conversation.findById(conversationId).populate('participants', 'name avatar');
      if (!conversation) return socket.emit('error', { message: 'Conversation not found' });

      const isParticipant = conversation.participants.map(p => p._id.toString()).includes(userId);
      if (!isParticipant) return socket.emit('error', { message: 'Unauthorized' });

      // Save message to DB
      const message = await Message.create({
        conversationId,
        senderId: socket.user._id,
        type,
        text,
        fileUrl,
        fileName,
        fileSize,
        readBy: [socket.user._id],
      });

      const populated = await message.populate('senderId', 'name avatar');

      // Update conversation last message
      const unreadMap = conversation.unreadCount || new Map();
      conversation.participants.forEach(p => {
        if (p._id.toString() !== userId) {
          const current = unreadMap.get(p._id.toString()) || 0;
          unreadMap.set(p._id.toString(), current + 1);
        }
      });
      conversation.lastMessage = { text: text || `📎 ${fileName}`, senderId: socket.user._id, timestamp: new Date() };
      conversation.unreadCount = unreadMap;
      await conversation.save();

      // Emit to all participants in the conversation room
      io.to(`conv:${conversationId}`).emit('message:new', populated);

      // Notify recipients who are not in the room
      const recipients = conversation.participants.filter(p => p._id.toString() !== userId);
      for (const recipient of recipients) {
        await createNotification({
          userId: recipient._id,
          type: 'message_received',
          title: `New message from ${socket.user.name}`,
          body: text || `Sent a ${type}`,
          link: `/messages?conv=${conversationId}`,
        });
      }
    } catch (err) {
      logger.error('message:send error', err);
      socket.emit('error', { message: 'Failed to send message' });
    }
  });

  // Mark messages as read
  socket.on('message:read', async ({ conversationId }) => {
    try {
      await Message.updateMany(
        { conversationId, readBy: { $ne: socket.user._id } },
        { $addToSet: { readBy: socket.user._id } }
      );

      // Reset unread count
      const conversation = await Conversation.findById(conversationId);
      if (conversation) {
        const unreadMap = conversation.unreadCount || new Map();
        unreadMap.set(userId, 0);
        conversation.unreadCount = unreadMap;
        await conversation.save();
      }

      // Notify sender that messages are seen
      io.to(`conv:${conversationId}`).emit('message:seen', { conversationId, userId });
    } catch (err) {
      logger.error('message:read error', err);
    }
  });

  // Typing indicator
  socket.on('typing:start', ({ conversationId }) => {
    socket.to(`conv:${conversationId}`).emit('typing:start', {
      userId,
      name: socket.user.name,
    });
  });

  socket.on('typing:stop', ({ conversationId }) => {
    socket.to(`conv:${conversationId}`).emit('typing:stop', { userId });
  });
};

module.exports = { registerChatHandlers };
