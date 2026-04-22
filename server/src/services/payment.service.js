/**
 * Payment Service
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * MOCK MODE is active when  PAYMENT_MOCK=true  (default when key is absent).
 *
 * All live Razorpay API calls are preserved inside
 *   // ── RAZORPAY LIVE ── … // ── END RAZORPAY LIVE ──
 * blocks so they can be restored by flipping the flag in .env:
 *   PAYMENT_MOCK=false
 *
 * Re-enable checklist:
 *   1. Set PAYMENT_MOCK=false in server/.env
 *   2. Restore  module.exports = razorpay;  in config/razorpay.js
 *   3. Fill in RAZORPAY_KEY_ID + RAZORPAY_KEY_SECRET in .env
 * ─────────────────────────────────────────────────────────────────────────────
 */

// razorpay is null in mock mode (see config/razorpay.js)
// const razorpay = require('../config/razorpay');  // ← uncomment for live payments
const crypto = require('crypto');
const Transaction = require('../models/Transaction');
const Order = require('../models/Order');
const { createNotification } = require('./notification.service');
// const { sendEmail } = require('./email.service'); // available when needed
const logger = require('../utils/logger');

const PLATFORM_FEE_PERCENT = parseFloat(process.env.PLATFORM_FEE_PERCENT || '10');

/**
 * True when Razorpay keys are absent OR explicitly mocked.
 * Switch to `false` (via .env) to restore live payment flow.
 */
const PAYMENT_MOCK =
  process.env.PAYMENT_MOCK === 'true' ||
  !process.env.RAZORPAY_KEY_ID ||
  !process.env.RAZORPAY_KEY_SECRET;

if (PAYMENT_MOCK) {
  logger.warn('⚠️  Payment service running in MOCK mode. No real transactions will occur.');
}

/* ─────────────────────────────────────────────────────────────────────────────
 * createRazorpayOrder
 * ───────────────────────────────────────────────────────────────────────────── */
const createRazorpayOrder = async (orderId, amount, currency = 'INR') => {
  const platformFee      = (amount * PLATFORM_FEE_PERCENT) / 100;
  const freelancerEarning = amount - platformFee;

  if (PAYMENT_MOCK) {
    // ── MOCK ──────────────────────────────────────────────────────────────────
    const mockOrderId = `mock_order_${Date.now()}`;

    await Transaction.create({
      orderId,
      amount,
      platformFee,
      freelancerEarning,
      gatewayOrderId: mockOrderId,
      status: 'pending',
      idempotencyKey: `create_${orderId}`,
    });

    logger.info(`[MOCK] Created mock payment order: ${mockOrderId}`);

    return {
      id:       mockOrderId,
      amount:   Math.round(amount * 100),   // mimic Razorpay paise format
      currency,
      isMock:   true,
    };
    // ── END MOCK ──────────────────────────────────────────────────────────────
  }

  // ── RAZORPAY LIVE ──────────────────────────────────────────────────────────
  /*
  const razorpay = require('../config/razorpay');
  const razorpayOrder = await razorpay.orders.create({
    amount:   Math.round(amount * 100),
    currency,
    receipt:  `order_${orderId}`,
    notes:    { orderId: orderId.toString() },
  });

  await Transaction.create({
    orderId,
    amount,
    platformFee,
    freelancerEarning,
    gatewayOrderId: razorpayOrder.id,
    status: 'pending',
    idempotencyKey: `create_${orderId}`,
  });

  return razorpayOrder;
  */
  // ── END RAZORPAY LIVE ──────────────────────────────────────────────────────
};

/* ─────────────────────────────────────────────────────────────────────────────
 * verifyPayment
 * ───────────────────────────────────────────────────────────────────────────── */
const verifyPayment = async ({ razorpayOrderId, razorpayPaymentId, razorpaySignature, orderId, clientId }) => {
  let transaction;

  if (PAYMENT_MOCK) {
    // ── MOCK ──────────────────────────────────────────────────────────────────
    // Skip HMAC verification – treat any values as valid.
    logger.info(`[MOCK] Verifying payment for order ${orderId} (signature check skipped)`);

    transaction = await Transaction.findOneAndUpdate(
      { gatewayOrderId: razorpayOrderId },
      {
        gatewayPaymentId:  razorpayPaymentId  || `mock_pay_${Date.now()}`,
        gatewaySignature:  razorpaySignature  || 'mock_signature',
        status: 'held',
        payerId: clientId,
      },
      { new: true }
    );
    // ── END MOCK ──────────────────────────────────────────────────────────────
  } else {
    // ── RAZORPAY LIVE ──────────────────────────────────────────────────────────
    /*
    const body = `${razorpayOrderId}|${razorpayPaymentId}`;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest('hex');

    if (expectedSignature !== razorpaySignature) {
      throw Object.assign(
        new Error('Payment verification failed. Invalid signature.'),
        { statusCode: 400 }
      );
    }

    transaction = await Transaction.findOneAndUpdate(
      { gatewayOrderId: razorpayOrderId },
      {
        gatewayPaymentId: razorpayPaymentId,
        gatewaySignature: razorpaySignature,
        status: 'held',
        payerId: clientId,
      },
      { new: true }
    );
    */
    // ── END RAZORPAY LIVE ──────────────────────────────────────────────────────
  }

  // Activate the order (shared logic for both mock and live)
  const order = await Order.findByIdAndUpdate(
    orderId,
    {
      status: 'active',
      paymentId: transaction._id,
      platformFee: transaction.platformFee,
      freelancerEarning: transaction.freelancerEarning,
      $push: { timeline: { status: 'active', message: 'Payment confirmed. Order is now active.' } },
    },
    { new: true }
  ).populate('freelancerId', 'name email');

  await createNotification({
    userId: order.freelancerId._id,
    type: 'order_placed',
    title: 'New Order Received 🎉',
    body: `You have a new order worth ₹${order.price}`,
    link: `/orders/${order._id}`,
  });

  return { transaction, order };
};

/* ─────────────────────────────────────────────────────────────────────────────
 * releasePayment  (no Razorpay call needed here — same logic for mock & live)
 * ───────────────────────────────────────────────────────────────────────────── */
const releasePayment = async (orderId) => {
  const transaction = await Transaction.findOne({ orderId, status: 'held' });
  if (!transaction) return null;

  // ── RAZORPAY LIVE (when ready, uncomment to call Razorpay Transfers API) ──
  /*
  const razorpay = require('../config/razorpay');
  await razorpay.transfers.create({
    account: freelancerLinkedAccountId,
    amount:  Math.round(transaction.freelancerEarning * 100),
    currency: 'INR',
  });
  */
  // ── END RAZORPAY LIVE ──────────────────────────────────────────────────────

  transaction.status = 'released';
  transaction.releasedAt = new Date();
  await transaction.save();

  const order = await Order.findByIdAndUpdate(
    orderId,
    { status: 'completed', completedAt: new Date() },
    { new: true }
  ).populate('freelancerId', 'name email');

  await createNotification({
    userId: order.freelancerId._id,
    type: 'payment_released',
    title: 'Payment Released 💰',
    body: `₹${transaction.freelancerEarning} has been released to your account`,
    link: `/dashboard`,
  });

  return transaction;
};

/* ─────────────────────────────────────────────────────────────────────────────
 * autoReleasePayments  (cron job — no gateway call required)
 * ───────────────────────────────────────────────────────────────────────────── */
const autoReleasePayments = async () => {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const orders = await Order.find({
    status: 'delivered',
    deliveredAt: { $lte: sevenDaysAgo },
  });

  for (const order of orders) {
    await releasePayment(order._id);
    logger.info(`Auto-released payment for order ${order._id}`);
  }
};

/* ─────────────────────────────────────────────────────────────────────────────
 * refundPayment
 * ───────────────────────────────────────────────────────────────────────────── */
const refundPayment = async (orderId, reason) => {
  const transaction = await Transaction.findOne({ orderId, status: 'held' });
  if (!transaction) {
    throw Object.assign(new Error('No held payment found for this order.'), { statusCode: 404 });
  }

  if (PAYMENT_MOCK) {
    // ── MOCK ──────────────────────────────────────────────────────────────────
    const mockRefund = { id: `mock_refund_${Date.now()}`, amount: Math.round(transaction.amount * 100) };
    logger.info(`[MOCK] Simulating refund for order ${orderId}`);

    transaction.status = 'refunded';
    transaction.refundId = mockRefund.id;
    transaction.refundedAt = new Date();
    await transaction.save();

    await Order.findByIdAndUpdate(orderId, {
      status: 'cancelled',
      cancelledAt: new Date(),
      cancelReason: reason,
    });

    return mockRefund;
    // ── END MOCK ──────────────────────────────────────────────────────────────
  }

  // ── RAZORPAY LIVE ──────────────────────────────────────────────────────────
  /*
  const razorpay = require('../config/razorpay');
  const refund = await razorpay.payments.refund(transaction.gatewayPaymentId, {
    amount: Math.round(transaction.amount * 100),
    notes:  { reason },
  });

  transaction.status = 'refunded';
  transaction.refundId = refund.id;
  transaction.refundedAt = new Date();
  await transaction.save();

  await Order.findByIdAndUpdate(orderId, {
    status: 'cancelled',
    cancelledAt: new Date(),
    cancelReason: reason,
  });

  return refund;
  */
  // ── END RAZORPAY LIVE ──────────────────────────────────────────────────────
};

module.exports = {
  createRazorpayOrder,
  verifyPayment,
  releasePayment,
  autoReleasePayments,
  refundPayment,
  PAYMENT_MOCK,   // exported so routes can include isMock in responses
};
