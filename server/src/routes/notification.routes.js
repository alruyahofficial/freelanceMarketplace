const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { getNotifications, markAllRead, markOneRead } = require('../services/notification.service');
const { success } = require('../utils/apiResponse');

// GET /api/notifications
router.get('/', protect, asyncHandler(async (req, res) => {
  const result = await getNotifications(req.user._id, req.query.page, req.query.limit);
  return success(res, result);
}));

// PATCH /api/notifications/read-all
router.patch('/read-all', protect, asyncHandler(async (req, res) => {
  await markAllRead(req.user._id);
  return success(res, {}, 'All notifications marked as read.');
}));

// PATCH /api/notifications/:id/read
router.patch('/:id/read', protect, asyncHandler(async (req, res) => {
  const notification = await markOneRead(req.params.id, req.user._id);
  return success(res, notification);
}));

module.exports = router;
