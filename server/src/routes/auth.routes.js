const express = require('express');
const router = express.Router();
const { asyncHandler } = require('../middleware/errorHandler');
const { protect } = require('../middleware/auth');
const rateLimit = require('express-rate-limit');
const authService = require('../services/auth.service');
const { success, created, error } = require('../utils/apiResponse');

// Strict limiter for auth routes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { success: false, message: 'Too many auth attempts, please try again later.' },
});

// POST /api/auth/register
router.post('/register', authLimiter, asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password) return error(res, 'Name, email and password are required.', 422);
  if (password.length < 8) return error(res, 'Password must be at least 8 characters.', 422);

  const user = await authService.register({ name, email, password, role });
  return created(res, user, 'Registration successful. Please verify your email.');
}));

// POST /api/auth/login
router.post('/login', authLimiter, asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return error(res, 'Email and password are required.', 422);

  const result = await authService.login({ email, password }, res);
  return success(res, result, 'Login successful.');
}));

// POST /api/auth/refresh
router.post('/refresh', asyncHandler(async (req, res) => {
  const result = await authService.refreshTokens(req, res);
  return success(res, result, 'Token refreshed.');
}));

// POST /api/auth/logout
router.post('/logout', protect, asyncHandler(async (req, res) => {
  authService.logout(res);
  return success(res, {}, 'Logged out successfully.');
}));

// POST /api/auth/verify-email
router.post('/verify-email', asyncHandler(async (req, res) => {
  const { token } = req.body;
  if (!token) return error(res, 'Token is required.', 422);
  await authService.verifyEmail(token);
  return success(res, {}, 'Email verified successfully.');
}));

// POST /api/auth/forgot-password
router.post('/forgot-password', authLimiter, asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) return error(res, 'Email is required.', 422);
  await authService.forgotPassword(email);
  return success(res, {}, 'Password reset link sent if account exists.');
}));

// PATCH /api/auth/reset-password
router.patch('/reset-password', asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  if (!token || !password) return error(res, 'Token and new password are required.', 422);
  if (password.length < 8) return error(res, 'Password must be at least 8 characters.', 422);
  await authService.resetPassword(token, password);
  return success(res, {}, 'Password reset successful.');
}));

// GET /api/auth/me
router.get('/me', protect, asyncHandler(async (req, res) => {
  return success(res, req.user, 'User fetched.');
}));

module.exports = router;
