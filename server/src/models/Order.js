const mongoose = require('mongoose');

const timelineEventSchema = new mongoose.Schema({
  status: String,
  message: String,
  timestamp: { type: Date, default: Date.now },
});

const orderSchema = new mongoose.Schema({
  gigId: { type: mongoose.Schema.Types.ObjectId, ref: 'Gig', required: true },
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  freelancerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  packageName: { type: String, enum: ['basic', 'standard', 'premium'], required: true },
  price: { type: Number, required: true },
  platformFee: { type: Number, default: 0 },
  freelancerEarning: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['pending_payment', 'active', 'revision', 'delivered', 'completed', 'cancelled', 'disputed'],
    default: 'pending_payment',
    index: true,
  },
  requirements: { type: String },           // Filled by client after ordering
  deliveryFiles: [String],                  // Cloudinary URLs
  revisionCount: { type: Number, default: 0 },
  maxRevisions: { type: Number, default: 1 },
  dueDate: { type: Date },
  deliveredAt: Date,
  completedAt: Date,
  cancelledAt: Date,
  timeline: [timelineEventSchema],
  paymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Transaction' },
  conversationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation' },
  disputeReason: String,
  cancelReason: String,
}, { timestamps: true });

orderSchema.index({ clientId: 1, status: 1 });
orderSchema.index({ freelancerId: 1, status: 1 });
orderSchema.index({ gigId: 1 });
orderSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Order', orderSchema);
