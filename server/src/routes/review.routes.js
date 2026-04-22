const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { asyncHandler } = require('../middleware/errorHandler');
const Review = require('../models/Review');
const Order = require('../models/Order');
const Gig = require('../models/Gig');
const User = require('../models/User');
const { success, created, notFound, forbidden, error } = require('../utils/apiResponse');

// POST /api/reviews - Submit review (after order completes)
router.post('/', protect, asyncHandler(async (req, res) => {
  const { orderId, rating, comment } = req.body;
  if (!orderId || !rating || !comment) return error(res, 'orderId, rating, comment required.', 422);

  const order = await Order.findById(orderId);
  if (!order) return notFound(res, 'Order not found.');
  if (order.status !== 'completed') return error(res, 'Can only review completed orders.', 400);

  const isClient = order.clientId.toString() === req.user._id.toString();
  const isFreelancer = order.freelancerId.toString() === req.user._id.toString();
  if (!isClient && !isFreelancer) return forbidden(res);

  const existing = await Review.findOne({ orderId, reviewerId: req.user._id });
  if (existing) return error(res, 'You have already reviewed this order.', 409);

  const type = isClient ? 'client_to_freelancer' : 'freelancer_to_client';
  const revieweeId = isClient ? order.freelancerId : order.clientId;

  const review = await Review.create({
    orderId, gigId: order.gigId, reviewerId: req.user._id,
    revieweeId, rating, comment, type,
  });

  // Update reviewee's rating
  const allReviews = await Review.find({ revieweeId });
  const avgRating = allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length;
  await User.findByIdAndUpdate(revieweeId, { 'rating.avg': avgRating.toFixed(1), 'rating.count': allReviews.length });

  // Update gig's rating (if client reviewed)
  if (isClient) {
    const gigReviews = await Review.find({ gigId: order.gigId, type: 'client_to_freelancer' });
    const gigAvg = gigReviews.reduce((sum, r) => sum + r.rating, 0) / gigReviews.length;
    await Gig.findByIdAndUpdate(order.gigId, { 'stats.rating': gigAvg.toFixed(1), 'stats.ratingCount': gigReviews.length });
  }

  return created(res, review, 'Review submitted.');
}));

// GET /api/reviews/gig/:gigId - Reviews for a gig
router.get('/gig/:gigId', asyncHandler(async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [reviews, total] = await Promise.all([
    Review.find({ gigId: req.params.gigId, type: 'client_to_freelancer' })
      .populate('reviewerId', 'name avatar')
      .sort({ createdAt: -1 })
      .skip(skip).limit(parseInt(limit)),
    Review.countDocuments({ gigId: req.params.gigId, type: 'client_to_freelancer' }),
  ]);
  return success(res, reviews, 'Reviews fetched.', 200, { page: +page, total, pages: Math.ceil(total / +limit) });
}));

// GET /api/reviews/user/:userId - User's received reviews
router.get('/user/:userId', asyncHandler(async (req, res) => {
  const reviews = await Review.find({ revieweeId: req.params.userId })
    .populate('reviewerId', 'name avatar')
    .sort({ createdAt: -1 })
    .limit(20);
  return success(res, reviews);
}));

// PATCH /api/reviews/:id/respond - Freelancer responds to review
router.patch('/:id/respond', protect, authorize('freelancer'), asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) return notFound(res);
  if (review.revieweeId.toString() !== req.user._id.toString()) return forbidden(res);
  review.freelancerResponse = req.body.response;
  await review.save();
  return success(res, review, 'Response added.');
}));

module.exports = router;
