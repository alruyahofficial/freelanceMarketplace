const razorpay = require('../config/razorpay');
const crypto = require('crypto');
const Transaction = require('../models/Transaction');
const Order = require('../models/Order');
const { createNotification } = require('./notification.service');
const { sendEmail } = require('./email.service');
const logger = require('../utils/logger');

const PLATFORM_FEE_PERCENT = parseFloat(process.env.PLATFORM_FEE_PERCENT || '10');

const createRazorpayOrder = async (orderId, amount, currency = 'INR') => {
  const razorpayOrder = await razorpay.orders.create({
    amount: Math.round(amount * 100), // paise
    currency,
    receipt: `order_${orderId}`,
    notes: { orderId: orderId.toString() },
  });

  await Transaction.create({
    orderId,
    amount,
    platformFee: (amount * PLATFORM_FEE_PERCENT) / 100,
    freelancerEarning: amount - (amount * PLATFORM_FEE_PERCENT) / 100,
    gatewayOrderId: razorpayOrder.id,
    status: 'pending',
    idempotencyKey: `create_${orderId}`,
  });

  return razorpayOrder;
};

const verifyPayment = async ({ razorpayOrderId, razorpayPaymentId, razorpaySignature, orderId, clientId }) => {
  // HMAC signature verification
  const body = `${razorpayOrderId}|${razorpayPaymentId}`;
  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(body)
    .digest('hex');

  if (expectedSignature !== razorpaySignature) {
    throw Object.assign(new Error('Payment verification failed. Invalid signature.'), { statusCode: 400 });
  }

  // Update transaction
  const transaction = await Transaction.findOneAndUpdate(
    { gatewayOrderId: razorpayOrderId },
    {
      gatewayPaymentId: razorpayPaymentId,
      gatewaySignature: razorpaySignature,
      status: 'held',
      payerId: clientId,
    },
    { new: true }
  );

  // Activate the order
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

  // Notify freelancer
  await createNotification({
    userId: order.freelancerId._id,
    type: 'order_placed',
    title: 'New Order Received 🎉',
    body: `You have a new order worth ₹${order.price}`,
    link: `/orders/${order._id}`,
  });

  return { transaction, order };
};

const releasePayment = async (orderId) => {
  const transaction = await Transaction.findOne({ orderId, status: 'held' });
  if (!transaction) return null;

  // In production: call Razorpay Transfers API here
  // await razorpay.transfers.create({ account: freelancerAccountId, amount: transaction.freelancerEarning * 100 });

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

// Cron job — auto-release payments after 7 days of delivery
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

const refundPayment = async (orderId, reason) => {
  const transaction = await Transaction.findOne({ orderId, status: 'held' });
  if (!transaction) throw Object.assign(new Error('No held payment found for this order.'), { statusCode: 404 });

  const refund = await razorpay.payments.refund(transaction.gatewayPaymentId, {
    amount: Math.round(transaction.amount * 100),
    notes: { reason },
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
};

module.exports = { createRazorpayOrder, verifyPayment, releasePayment, autoReleasePayments, refundPayment };
