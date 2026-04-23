const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { uploadMessage } = require('../middleware/upload');
const { uploadToCloudinary } = require('../utils/cloudinaryUpload');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const { success, created, notFound, forbidden, error } = require('../utils/apiResponse');

// GET /api/conversations - Get all conversations for user
router.get('/', protect, asyncHandler(async (req, res) => {
  const conversations = await Conversation.find({ participants: req.user._id })
    .populate('participants', 'name avatar lastSeen')
    .populate('gigId', 'title')
    .populate('orderId', 'status packageName price')
    .sort({ updatedAt: -1 });
  return success(res, conversations);
}));

// POST /api/conversations - Get or create conversation with another user
router.post('/', protect, asyncHandler(async (req, res) => {
  const { recipientId, gigId } = req.body;
  if (!recipientId) return error(res, 'recipientId is required.', 422);
  if (recipientId === req.user._id.toString()) return error(res, 'Cannot message yourself.', 400);

  let conversation = await Conversation.findOne({
    participants: { $all: [req.user._id, recipientId] },
    gigId: gigId || null,
  }).populate('participants', 'name avatar lastSeen email').populate('gigId', 'title');

  const isNew = !conversation;

  if (!conversation) {
    conversation = await Conversation.create({ participants: [req.user._id, recipientId], gigId });
    conversation = await conversation.populate('participants', 'name avatar lastSeen email').populate('gigId', 'title');
  }

  // If new conversation, notify freelancer
  if (isNew && gigId) {
    const freelancer = conversation.participants.find(p => p._id.toString() !== req.user._id.toString());
    const client = conversation.participants.find(p => p._id.toString() === req.user._id.toString());

    // In-app notification
    const { createNotification } = require('../services/notification.service');
    await createNotification({
      userId: freelancer._id,
      type: 'message',
      title: 'New Client Interest',
      body: `${client.name} is interested in your gig "${conversation.gigId.title}"`,
      link: `/chat/${conversation._id}`,
      metadata: { conversationId: conversation._id, gigId },
    });

    // Email notification
    const { sendEmail } = require('../services/email.service');
    await sendEmail({
      to: freelancer.email,
      subject: `New Client Interested in Your Gig`,
      html: `
        <h2>Hello ${freelancer.name},</h2>
        <p>A client named <strong>${client.name}</strong> is interested in your gig "<strong>${conversation.gigId.title}</strong>".</p>
        <p>They have initiated a conversation. Click below to start chatting:</p>
        <a href="${process.env.FRONTEND_URL}/chat/${conversation._id}" style="background-color: #6366f1; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Open Chat</a>
        <p>Best regards,<br>Freelance Marketplace Team</p>
      `,
    });
  }

  return success(res, conversation);
}));

// GET /api/conversations/:id/messages - Paginated messages
router.get('/:id/messages', protect, asyncHandler(async (req, res) => {
  const conversation = await Conversation.findById(req.params.id);
  if (!conversation) return notFound(res, 'Conversation not found.');
  if (!conversation.participants.map(String).includes(req.user._id.toString())) return forbidden(res);

  const { page = 1, limit = 50 } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [messages, total] = await Promise.all([
    Message.find({ conversationId: req.params.id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate('senderId', 'name avatar'),
    Message.countDocuments({ conversationId: req.params.id }),
  ]);

  // Mark messages as read
  await Message.updateMany(
    { conversationId: req.params.id, readBy: { $ne: req.user._id } },
    { $addToSet: { readBy: req.user._id } }
  );

  // Reset unread count
  const unreadMap = conversation.unreadCount || new Map();
  unreadMap.set(req.user._id.toString(), 0);
  conversation.unreadCount = unreadMap;
  await conversation.save();

  return success(res, messages.reverse(), 'Messages fetched.', 200, {
    page: +page, total, pages: Math.ceil(total / +limit),
  });
}));

// POST /api/conversations/:id/messages - Send a message
router.post('/:id/messages', protect, asyncHandler(async (req, res) => {
  const { text } = req.body;
  if (!text || !text.trim()) return error(res, 'Message text is required.', 422);

  const conversation = await Conversation.findById(req.params.id);
  if (!conversation) return notFound(res, 'Conversation not found.');
  if (!conversation.participants.map(String).includes(req.user._id.toString())) return forbidden(res);

  const message = await Message.create({
    conversationId: req.params.id,
    senderId: req.user._id,
    type: 'text',
    text: text.trim(),
  });

  conversation.lastMessage = { text: text.trim(), senderId: req.user._id, timestamp: new Date() };
  conversation.updatedAt = new Date();
  await conversation.save();

  // Populate sender
  await message.populate('senderId', 'name avatar');

  return created(res, message, 'Message sent.');
}));

// POST /api/conversations/:id/offer - Send custom offer
router.post('/:id/offer', protect, asyncHandler(async (req, res) => {
  const { price, deliveryDays, description } = req.body;
  if (!price || !deliveryDays || !description) return error(res, 'price, deliveryDays, description required.', 422);

  const conversation = await Conversation.findById(req.params.id);
  if (!conversation) return notFound(res);
  if (!conversation.participants.map(String).includes(req.user._id.toString())) return forbidden(res);

  const message = await Message.create({
    conversationId: req.params.id,
    senderId: req.user._id,
    type: 'offer',
    offerDetails: { price, deliveryDays, description, status: 'pending' },
  });

  conversation.lastMessage = { text: `Custom Offer: ₹${price}`, senderId: req.user._id, timestamp: new Date() };
  conversation.updatedAt = new Date();
  await conversation.save();

  return created(res, message, 'Offer sent.');
}));

// PATCH /api/conversations/:id/offer/:offerId - Accept/Reject offer
router.patch('/:id/offer/:offerId', protect, asyncHandler(async (req, res) => {
  const { action } = req.body; // 'accepted' or 'rejected'
  if (!['accepted', 'rejected'].includes(action)) return error(res, 'Action must be accepted or rejected.', 422);

  const message = await Message.findById(req.params.offerId);
  if (!message || message.type !== 'offer') return notFound(res, 'Offer not found.');
  if (message.senderId.toString() === req.user._id.toString()) return forbidden(res, 'Cannot respond to your own offer.');

  message.offerDetails.status = action;
  await message.save();
  return success(res, message, `Offer ${action}.`);
}));

// POST /api/conversations/:id/upload - Upload file in chat
router.post('/:id/upload', protect, uploadMessage.single('file'), asyncHandler(async (req, res) => {
  if (!req.file) return error(res, 'No file uploaded.', 400);
  const conversation = await Conversation.findById(req.params.id);
  if (!conversation) return notFound(res);
  if (!conversation.participants.map(String).includes(req.user._id.toString())) return forbidden(res);

  const result = await uploadToCloudinary(req.file.buffer, {
    folder: 'freelance_marketplace/messages',
    resource_type: 'auto',
  });

  return success(res, {
    fileUrl:      result.secure_url,
    fileName:     req.file.originalname,
    fileSize:     req.file.size,
    resourceType: result.resource_type,
  }, 'File uploaded.');
}));

module.exports = router;
