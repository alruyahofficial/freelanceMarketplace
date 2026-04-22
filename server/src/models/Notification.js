const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: {
    type: String,
    enum: ['order_placed', 'order_delivered', 'order_completed', 'message_received',
           'payment_released', 'review_received', 'dispute_raised', 'offer_received', 'system'],
    required: true,
  },
  title: { type: String, required: true },
  body: { type: String, required: true },
  link: String,          // Frontend route to navigate on click
  isRead: { type: Boolean, default: false, index: true },
  metadata: mongoose.Schema.Types.Mixed,
}, { timestamps: true });

notificationSchema.index({ userId: 1, isRead: 1 });
notificationSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
