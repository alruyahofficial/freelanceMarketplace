const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { asyncHandler } = require('../middleware/errorHandler');
const User = require('../models/User');
const Gig = require('../models/Gig');
const Order = require('../models/Order');
const Transaction = require('../models/Transaction');
const { success } = require('../utils/apiResponse');

// All admin routes require auth + admin role
router.use(protect, authorize('admin'));

// GET /api/admin/stats - Platform stats
router.get('/stats', asyncHandler(async (req, res) => {
  const [users, gigs, orders, revenue] = await Promise.all([
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    Gig.countDocuments({ status: 'active' }),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Transaction.aggregate([
      { $match: { status: { $in: ['held', 'released'] } } },
      { $group: { _id: null, total: { $sum: '$amount' }, fees: { $sum: '$platformFee' } } },
    ]),
  ]);
  return success(res, { users, gigs, orders, revenue: revenue[0] || {} });
}));

// GET /api/admin/users - List users
router.get('/users', asyncHandler(async (req, res) => {
  const { role, page = 1, limit = 20, search } = req.query;
  const filter = {};
  if (role) filter.role = role;
  if (search) filter.$text = { $search: search };

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [users, total] = await Promise.all([
    User.find(filter).select('-passwordHash').skip(skip).limit(parseInt(limit)).sort({ createdAt: -1 }),
    User.countDocuments(filter),
  ]);
  return success(res, users, 'Users fetched.', 200, { page: +page, total, pages: Math.ceil(total / +limit) });
}));

// PATCH /api/admin/users/:id/toggle - Activate/Deactivate user
router.patch('/users/:id/toggle', asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.params.id,
    [{ $set: { isActive: { $not: '$isActive' } } }],
    { new: true }
  );
  return success(res, user, `User ${user.isActive ? 'activated' : 'deactivated'}.`);
}));

// GET /api/admin/disputes - List disputed orders
router.get('/disputes', asyncHandler(async (req, res) => {
  const orders = await Order.find({ status: 'disputed' })
    .populate('clientId', 'name email')
    .populate('freelancerId', 'name email')
    .populate('gigId', 'title')
    .sort({ updatedAt: -1 });
  return success(res, orders);
}));

// PATCH /api/admin/disputes/:id/resolve - Resolve dispute
router.patch('/disputes/:id/resolve', asyncHandler(async (req, res) => {
  const { resolution } = req.body; // 'refund' or 'release'
  const order = await Order.findById(req.params.id);
  if (!order || order.status !== 'disputed') return success(res, {}, 'No dispute found.', 404);

  if (resolution === 'refund') {
    const { refundPayment } = require('../services/payment.service');
    await refundPayment(order._id, 'Admin resolved: refund to client');
  } else if (resolution === 'release') {
    const { releasePayment } = require('../services/payment.service');
    await releasePayment(order._id);
  }

  return success(res, {}, `Dispute resolved with: ${resolution}`);
}));

// GET /api/admin/gigs - List all gigs
router.get('/gigs', asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [gigs, total] = await Promise.all([
    Gig.find().populate('freelancerId', 'name email').skip(skip).limit(parseInt(limit)).sort({ createdAt: -1 }),
    Gig.countDocuments(),
  ]);
  return success(res, gigs, 'Gigs fetched.', 200, { page: +page, total, pages: Math.ceil(total / +limit) });
}));

module.exports = router;
