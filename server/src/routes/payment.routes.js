const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { asyncHandler } = require('../middleware/errorHandler');
const {
  createRazorpayOrder,
  verifyPayment,
  refundPayment,
  PAYMENT_MOCK,
} = require('../services/payment.service');
const Transaction = require('../models/Transaction');
const { success, created, notFound, error } = require('../utils/apiResponse');

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/payments/create-order
//   Mock mode  → returns a mock Razorpay-shaped object + isMock:true
//   Live mode  → creates a real Razorpay order (uncomment service code)
// ─────────────────────────────────────────────────────────────────────────────
router.post('/create-order', protect, authorize('client'), asyncHandler(async (req, res) => {
  const { orderId } = req.body;
  if (!orderId) return error(res, 'orderId is required.', 422);

  const Order = require('../models/Order');
  const order = await Order.findById(orderId);
  if (!order) return notFound(res, 'Order not found.');
  if (order.clientId.toString() !== req.user._id.toString()) return error(res, 'Unauthorized.', 403);
  if (order.status !== 'pending_payment') return error(res, 'Order is not pending payment.', 400);

  const gatewayOrder = await createRazorpayOrder(orderId, order.price);

  return created(res, {
    razorpayOrderId: gatewayOrder.id,
    amount:          gatewayOrder.amount,
    currency:        gatewayOrder.currency,
    isMock:          PAYMENT_MOCK,
    // key is only sent in live mode (no need to expose in mock)
    ...(PAYMENT_MOCK ? {} : { key: process.env.RAZORPAY_KEY_ID }),
  }, PAYMENT_MOCK ? 'Mock order created (payment simulation).' : 'Razorpay order created.');
}));

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/payments/verify
//   Mock mode  → accepts any fields (or auto-generates them)
//   Live mode  → validates HMAC signature (enforces all three fields)
// ─────────────────────────────────────────────────────────────────────────────
router.post('/verify', protect, authorize('client'), asyncHandler(async (req, res) => {
  const { orderId } = req.body;
  if (!orderId) return error(res, 'orderId is required.', 422);

  // In live mode all three Razorpay fields are mandatory.
  if (!PAYMENT_MOCK) {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;
    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return error(res, 'Missing payment verification fields.', 422);
    }
  }

  const {
    razorpayOrderId  = `mock_order_verify_${Date.now()}`,
    razorpayPaymentId = `mock_pay_${Date.now()}`,
    razorpaySignature = 'mock_signature',
  } = req.body;

  const result = await verifyPayment({
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
    orderId,
    clientId: req.user._id,
  });

  return success(
    res,
    { ...result, isMock: PAYMENT_MOCK },
    PAYMENT_MOCK
      ? 'Payment simulated successfully (mock mode). Order is now active!'
      : 'Payment verified. Order is now active!'
  );
}));

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/payments/history
// ─────────────────────────────────────────────────────────────────────────────
router.get('/history', protect, asyncHandler(async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const query = req.user.role === 'client' ? { payerId: req.user._id } : { payeeId: req.user._id };

  const [transactions, total] = await Promise.all([
    Transaction.find(query)
      .populate('orderId', 'packageName')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit)),
    Transaction.countDocuments(query),
  ]);

  return success(res, transactions, 'Transactions fetched.', 200, {
    page: +page, total, pages: Math.ceil(total / +limit),
  });
}));

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/payments/refund/:orderId  (admin only)
// ─────────────────────────────────────────────────────────────────────────────
router.post('/refund/:orderId', protect, authorize('admin'), asyncHandler(async (req, res) => {
  const refund = await refundPayment(req.params.orderId, req.body.reason || 'Admin initiated');
  return success(
    res,
    refund,
    PAYMENT_MOCK ? 'Refund simulated (mock mode).' : 'Refund initiated.'
  );
}));

module.exports = router;
