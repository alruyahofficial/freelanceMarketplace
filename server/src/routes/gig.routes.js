const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { asyncHandler } = require('../middleware/errorHandler');
const { uploadGigGallery } = require('../middleware/upload');
const { uploadManyToCloudinary } = require('../utils/cloudinaryUpload');
const Gig = require('../models/Gig');
const Review = require('../models/Review');
const { success, created, notFound, forbidden, error } = require('../utils/apiResponse');

// GET /api/gigs - List/Search gigs (public)
router.get('/', asyncHandler(async (req, res) => {
  const { search, category, minPrice, maxPrice, tags, sort, page = 1, limit = 12 } = req.query;
  const query = { status: 'active' };

  if (search) query.$text = { $search: search };
  if (category) query.category = category;
  if (tags) query.tags = { $in: tags.split(',') };
  if (minPrice || maxPrice) {
    query['packages.price'] = {};
    if (minPrice) query['packages.price'].$gte = +minPrice;
    if (maxPrice) query['packages.price'].$lte = +maxPrice;
  }

  const sortMap = {
    rating: { 'stats.rating': -1 },
    orders: { 'stats.orders': -1 },
    newest: { createdAt: -1 },
    price_asc: { 'packages.0.price': 1 },
    price_desc: { 'packages.0.price': -1 },
  };
  const sortOpt = sortMap[sort] || (search ? { score: { $meta: 'textScore' } } : { createdAt: -1 });

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [gigs, total] = await Promise.all([
    Gig.find(query).sort(sortOpt).skip(skip).limit(parseInt(limit)).populate('freelancerId', 'name avatar rating'),
    Gig.countDocuments(query),
  ]);

  return success(res, gigs, 'Gigs fetched.', 200, { page: +page, total, limit: +limit, pages: Math.ceil(total / +limit) });
}));

// GET /api/gigs/my - My gigs (freelancer)
router.get('/my', protect, authorize('freelancer', 'admin'), asyncHandler(async (req, res) => {
  const gigs = await Gig.find({ freelancerId: req.user._id });
  return success(res, gigs, 'Your gigs.');
}));

// GET /api/gigs/:id - Single gig detail (public)
router.get('/:id', asyncHandler(async (req, res) => {
  const gig = await Gig.findById(req.params.id).populate('freelancerId', 'name avatar bio rating skills college');
  if (!gig || gig.status === 'deleted') return notFound(res, 'Gig not found.');

  // Increment view count
  gig.stats.views += 1;
  await gig.save({ validateBeforeSave: false });

  const reviews = await Review.find({ gigId: gig._id })
    .populate('reviewerId', 'name avatar')
    .sort({ createdAt: -1 })
    .limit(10);

  return success(res, { gig, reviews });
}));

// POST /api/gigs - Create gig (freelancer)
router.post('/', protect, authorize('freelancer'), asyncHandler(async (req, res) => {
  const { title, description, category, tags, packages, requirements } = req.body;
  const gig = await Gig.create({ freelancerId: req.user._id, title, description, category, tags, packages, requirements });
  return created(res, gig, 'Gig created successfully.');
}));

// PUT /api/gigs/:id - Update gig (owner only)
router.put('/:id', protect, authorize('freelancer', 'admin'), asyncHandler(async (req, res) => {
  const gig = await Gig.findById(req.params.id);
  if (!gig) return notFound(res, 'Gig not found.');
  if (gig.freelancerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return forbidden(res, 'You can only edit your own gigs.');
  }

  const allowed = ['title', 'description', 'category', 'tags', 'packages', 'requirements', 'status'];
  allowed.forEach(f => { if (req.body[f] !== undefined) gig[f] = req.body[f]; });
  await gig.save();
  return success(res, gig, 'Gig updated.');
}));

// DELETE /api/gigs/:id - Soft delete
router.delete('/:id', protect, authorize('freelancer', 'admin'), asyncHandler(async (req, res) => {
  const gig = await Gig.findById(req.params.id);
  if (!gig) return notFound(res, 'Gig not found.');
  if (gig.freelancerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return forbidden(res, 'You can only delete your own gigs.');
  }
  gig.status = 'deleted';
  await gig.save();
  return success(res, {}, 'Gig deleted.');
}));

// POST /api/gigs/:id/gallery - Upload gallery images
router.post('/:id/gallery', protect, authorize('freelancer'), uploadGigGallery.array('images', 5), asyncHandler(async (req, res) => {
  const gig = await Gig.findById(req.params.id);
  if (!gig) return notFound(res, 'Gig not found.');
  if (gig.freelancerId.toString() !== req.user._id.toString()) return forbidden(res, 'Unauthorized.');
  if (!req.files?.length) return error(res, 'No files uploaded.', 400);

  const results = await uploadManyToCloudinary(
    req.files.map((f) => f.buffer),
    { folder: 'freelance_marketplace/gig_gallery', resource_type: 'image' }
  );
  const urls = results.map((r) => r.secure_url);
  gig.gallery.push(...urls);
  await gig.save();
  return success(res, gig.gallery, 'Gallery updated.');
}));

module.exports = router;
