const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema({
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }],
  gigId: { type: mongoose.Schema.Types.ObjectId, ref: 'Gig' },
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  lastMessage: {
    text: String,
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    timestamp: Date,
  },
  unreadCount: { type: Map, of: Number, default: {} },
}, { timestamps: true });

conversationSchema.index({ participants: 1 });
conversationSchema.index({ participants: 1, gigId: 1 });
conversationSchema.index({ updatedAt: -1 });

module.exports = mongoose.model('Conversation', conversationSchema);
