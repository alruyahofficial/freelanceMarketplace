const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { asyncHandler } = require('../middleware/errorHandler');
const { createRazorpayOrder, verifyPayment, refundPayment } = require('../services/payment.service');
const Transaction = require('../models/Transaction');
const { success, created, notFound, error } = require('../utils/apiResponse');

// POST /api/payments/create-order - Init Razorpay order
router.post('/create-order', protect, authorize('client'), asyncHandler(async (req, res) => {
  const { orderId } = req.body;
  if (!orderId) return error(res, 'orderId is required.', 422);

  const Order = require('../models/Order');
  const order = await Order.findById(orderId);
  if (!order) return notFound(res, 'Order not found.');
  if (order.clientId.toString() !== req.user._id.toString()) return error(res, 'Unauthorized.', 403);
  if (order.status !== 'pending_payment') return error(res, 'Order is not pending payment.', 400);

  const razorpayOrder = await createRazorpayOrder(orderId, order.price);
  return created(res, {
    razorpayOrderId: razorpayOrder.id,
    amount: razorpayOrder.amount,
    currency: razorpayOrder.currency,
    key: process.env.RAZORPAY_KEY_ID,
  });
}));

// POST /api/payments/verify - Verify Razorpay payment
router.post('/verify', protect, authorize('client'), asyncHandler(async (req, res) => {
  const { razorpayOrderId, razorpayPaymentId, razorpaySignature, orderId } = req.body;
  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature || !orderId) {
    return error(res, 'Missing payment verification fields.', 422);
  }
  const result = await verifyPayment({
    razorpayOrderId, razorpayPaymentId, razorpaySignature, orderId, clientId: req.user._id,
  });
  return success(res, result, 'Payment verified. Order is now active!');
}));

// GET /api/payments/history - Transaction history
router.get('/history', protect, asyncHandler(async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const query = req.user.role === 'client' ? { payerId: req.user._id } : { payeeId: req.user._id };

  const [transactions, total] = await Promise.all([
    Transaction.find(query).populate('orderId', 'packageName').sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
    Transaction.countDocuments(query),
  ]);

  return success(res, transactions, 'Transactions fetched.', 200, { page: +page, total, pages: Math.ceil(total / +limit) });
}));

// POST /api/payments/refund/:orderId - Admin refund
router.post('/refund/:orderId', protect, authorize('admin'), asyncHandler(async (req, res) => {
  const refund = await refundPayment(req.params.orderId, req.body.reason || 'Admin initiated');
  return success(res, refund, 'Refund initiated.');
}));

module.exports = router;
