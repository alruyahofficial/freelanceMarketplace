const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { uploadAvatar, uploadPortfolio } = require('../middleware/upload');
const { uploadToCloudinary } = require('../utils/cloudinaryUpload');
const User = require('../models/User');
const Gig = require('../models/Gig');
const Review = require('../models/Review');
const { success, notFound, error, forbidden } = require('../utils/apiResponse');

// GET /api/users/:username - Public profile
router.get('/:id', asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('-passwordHash -wallet -verificationToken -resetPasswordToken');
  if (!user) return notFound(res, 'User not found.');
  const gigs = user.role === 'freelancer' ? await Gig.find({ freelancerId: user._id, status: 'active' }) : [];
  const reviews = await Review.find({ revieweeId: user._id }).populate('reviewerId', 'name avatar').sort({ createdAt: -1 }).limit(10);
  return success(res, { user, gigs, reviews });
}));

// PUT /api/users/profile - Update own profile
router.put('/profile', protect, asyncHandler(async (req, res) => {
  const allowedFields = ['name', 'bio', 'skills', 'college', 'socialLinks'];
  const updates = {};
  allowedFields.forEach(field => { if (req.body[field] !== undefined) updates[field] = req.body[field]; });
  const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
  return success(res, user, 'Profile updated.');
}));

// POST /api/users/avatar - Upload avatar
router.post('/avatar', protect, uploadAvatar.single('avatar'), asyncHandler(async (req, res) => {
  if (!req.file) return error(res, 'No file uploaded.', 400);
  const result = await uploadToCloudinary(req.file.buffer, {
    folder: 'freelance_marketplace/avatars',
    transformation: [{ width: 400, height: 400, crop: 'fill', gravity: 'face' }],
  });
  const user = await User.findByIdAndUpdate(req.user._id, { avatar: result.secure_url }, { new: true });
  return success(res, { avatar: user.avatar }, 'Avatar updated.');
}));

// POST /api/users/portfolio - Add portfolio item
router.post('/portfolio', protect, uploadPortfolio.single('image'), asyncHandler(async (req, res) => {
  const { title, description, link } = req.body;
  const newItem = { title, description, link };
  if (req.file) {
    const result = await uploadToCloudinary(req.file.buffer, {
      folder: 'freelance_marketplace/portfolio',
    });
    newItem.imageUrl = result.secure_url;
  }
  const user = await User.findByIdAndUpdate(req.user._id, { $push: { portfolio: newItem } }, { new: true });
  return success(res, user.portfolio, 'Portfolio item added.');
}));

// DELETE /api/users/portfolio/:itemId - Remove portfolio item
router.delete('/portfolio/:itemId', protect, asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $pull: { portfolio: { _id: req.params.itemId } } },
    { new: true }
  );
  return success(res, user.portfolio, 'Portfolio item removed.');
}));

// PATCH /api/users/change-password
router.patch('/change-password', protect, asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) return error(res, 'Both passwords required.', 422);
  if (newPassword.length < 8) return error(res, 'Password must be at least 8 characters.', 422);

  const user = await User.findById(req.user._id).select('+passwordHash');
  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) return forbidden(res, 'Current password is incorrect.');

  user.passwordHash = newPassword;
  await user.save();
  return success(res, {}, 'Password changed successfully.');
}));

module.exports = router;
