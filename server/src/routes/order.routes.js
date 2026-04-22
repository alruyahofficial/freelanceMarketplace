const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { asyncHandler } = require('../middleware/errorHandler');
const { uploadDelivery } = require('../middleware/upload');
const { uploadManyToCloudinary } = require('../utils/cloudinaryUpload');
const Order = require('../models/Order');
const Gig = require('../models/Gig');
const Conversation = require('../models/Conversation');
const { createNotification } = require('../services/notification.service');
const { success, created, notFound, forbidden, error } = require('../utils/apiResponse');

// Helper: check order access
const checkAccess = (order, userId) => {
  return order.clientId.toString() === userId.toString() ||
         order.freelancerId.toString() === userId.toString();
};

// POST /api/orders - Place order (client)
router.post('/', protect, authorize('client'), asyncHandler(async (req, res) => {
  const { gigId, packageName } = req.body;
  if (!gigId || !packageName) return error(res, 'gigId and packageName are required.', 422);

  const gig = await Gig.findById(gigId);
  if (!gig || gig.status !== 'active') return notFound(res, 'Gig not found or not active.');

  const pkg = gig.packages.find(p => p.name === packageName);
  if (!pkg) return notFound(res, 'Package not found.');

  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + pkg.deliveryDays);

  // Create conversation for the order
  const conversation = await Conversation.create({
    participants: [req.user._id, gig.freelancerId],
    orderId: null, // will update below
  });

  const order = await Order.create({
    gigId,
    clientId: req.user._id,
    freelancerId: gig.freelancerId,
    packageName,
    price: pkg.price,
    maxRevisions: pkg.revisions,
    dueDate,
    conversationId: conversation._id,
    timeline: [{ status: 'pending_payment', message: 'Order placed. Awaiting payment.' }],
  });

  conversation.orderId = order._id;
  await conversation.save();

  return created(res, order, 'Order created. Please complete payment.');
}));

// GET /api/orders/my - All orders for logged-in user
router.get('/my', protect, asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 10 } = req.query;
  const isClient = req.user.role === 'client';
  const filter = isClient ? { clientId: req.user._id } : { freelancerId: req.user._id };
  if (status) filter.status = status;

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('gigId', 'title gallery packages')
      .populate(isClient ? 'freelancerId' : 'clientId', 'name avatar rating')
      .sort({ createdAt: -1 })
      .skip(skip).limit(parseInt(limit)),
    Order.countDocuments(filter),
  ]);

  return success(res, orders, 'Orders fetched.', 200, { page: +page, total, pages: Math.ceil(total / +limit) });
}));

// GET /api/orders/:id - Order detail
router.get('/:id', protect, asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('gigId', 'title gallery packages requirements')
    .populate('clientId', 'name avatar email')
    .populate('freelancerId', 'name avatar email')
    .populate('paymentId');

  if (!order) return notFound(res, 'Order not found.');
  if (!checkAccess(order, req.user._id) && req.user.role !== 'admin') return forbidden(res);
  return success(res, order);
}));

// PATCH /api/orders/:id/requirements - Client submits requirements
router.patch('/:id/requirements', protect, authorize('client'), asyncHandler(async (req, res) => {
  const { requirements } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) return notFound(res);
  if (order.clientId.toString() !== req.user._id.toString()) return forbidden(res);
  if (order.status !== 'active') return error(res, 'Order is not in active state.', 400);

  order.requirements = requirements;
  order.timeline.push({ status: 'active', message: 'Client submitted requirements.' });
  await order.save();

  await createNotification({
    userId: order.freelancerId,
    type: 'order_placed',
    title: 'Requirements Submitted',
    body: 'Your client has submitted the project requirements. You can start working!',
    link: `/orders/${order._id}`,
  });

  return success(res, order, 'Requirements submitted.');
}));

// PATCH /api/orders/:id/deliver - Freelancer delivers order
router.patch('/:id/deliver', protect, authorize('freelancer'), uploadDelivery.array('files', 5), asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return notFound(res);
  if (order.freelancerId.toString() !== req.user._id.toString()) return forbidden(res);
  if (!['active', 'revision'].includes(order.status)) return error(res, 'Order cannot be delivered in current state.', 400);

  // Upload any attached files to Cloudinary, then store the secure_urls
  let fileUrls = [];
  if (req.files?.length) {
    const results = await uploadManyToCloudinary(
      req.files.map((f) => f.buffer),
      { folder: 'freelance_marketplace/deliveries', resource_type: 'auto' }
    );
    fileUrls = results.map((r) => r.secure_url);
  }

  order.deliveryFiles = fileUrls;
  order.status = 'delivered';
  order.deliveredAt = new Date();
  order.timeline.push({ status: 'delivered', message: req.body.message || 'Work delivered. Please review and accept.' });
  await order.save();

  await createNotification({
    userId: order.clientId,
    type: 'order_delivered',
    title: 'Order Delivered! 📦',
    body: 'Your freelancer has delivered the work. Please review it.',
    link: `/orders/${order._id}`,
  });

  return success(res, order, 'Order delivered successfully.');
}));

// PATCH /api/orders/:id/accept - Client accepts delivery
router.patch('/:id/accept', protect, authorize('client'), asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return notFound(res);
  if (order.clientId.toString() !== req.user._id.toString()) return forbidden(res);
  if (order.status !== 'delivered') return error(res, 'Order has not been delivered yet.', 400);

  const { releasePayment } = require('../services/payment.service');
  await releasePayment(order._id);

  // Update gig stats
  await Gig.findByIdAndUpdate(order.gigId, { $inc: { 'stats.orders': 1 } });
  return success(res, {}, 'Delivery accepted. Payment released.');
}));

// PATCH /api/orders/:id/revision - Client requests revision
router.patch('/:id/revision', protect, authorize('client'), asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return notFound(res);
  if (order.clientId.toString() !== req.user._id.toString()) return forbidden(res);
  if (order.status !== 'delivered') return error(res, 'Can only request revision on delivered orders.', 400);
  if (order.revisionCount >= order.maxRevisions) return error(res, 'Maximum revisions reached.', 400);

  order.status = 'revision';
  order.revisionCount += 1;
  order.timeline.push({ status: 'revision', message: req.body.reason || 'Client requested a revision.' });
  await order.save();

  await createNotification({
    userId: order.freelancerId,
    type: 'order_placed',
    title: 'Revision Requested',
    body: `Client requested revision #${order.revisionCount}: ${req.body.reason || ''}`,
    link: `/orders/${order._id}`,
  });

  return success(res, order, 'Revision requested.');
}));

// PATCH /api/orders/:id/cancel - Cancel order
router.patch('/:id/cancel', protect, asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return notFound(res);
  if (!checkAccess(order, req.user._id)) return forbidden(res);
  if (['completed', 'cancelled'].includes(order.status)) return error(res, 'Order is already finalized.', 400);

  order.status = 'cancelled';
  order.cancelledAt = new Date();
  order.cancelReason = req.body.reason || '';
  order.timeline.push({ status: 'cancelled', message: 'Order cancelled.' });
  await order.save();

  return success(res, {}, 'Order cancelled.');
}));

// POST /api/orders/:id/dispute - Raise dispute
router.post('/:id/dispute', protect, asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return notFound(res);
  if (!checkAccess(order, req.user._id)) return forbidden(res);

  order.status = 'disputed';
  order.disputeReason = req.body.reason;
  order.timeline.push({ status: 'disputed', message: `Dispute raised: ${req.body.reason}` });
  await order.save();

  return success(res, order, 'Dispute raised. Admin will review.');
}));

module.exports = router;
