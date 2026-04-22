const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
  payerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  payeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  amount: { type: Number, required: true },
  platformFee: { type: Number, default: 0 },
  freelancerEarning: { type: Number },
  currency: { type: String, default: 'INR' },
  status: {
    type: String,
    enum: ['pending', 'held', 'released', 'refunded', 'failed'],
    default: 'pending',
    index: true,
  },
  gateway: { type: String, default: 'razorpay' },
  gatewayOrderId: String,
  gatewayPaymentId: String,
  gatewaySignature: String,
  refundId: String,
  releasedAt: Date,
  refundedAt: Date,
  idempotencyKey: { type: String, unique: true, sparse: true },
}, { timestamps: true });

module.exports = mongoose.model('Transaction', transactionSchema);
