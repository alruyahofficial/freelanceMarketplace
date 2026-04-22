const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const User = require('../models/User');
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require('../utils/jwt');
const { sendEmail } = require('./email.service');
const logger = require('../utils/logger');

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

const register = async ({ name, email, password, role }) => {
  const existing = await User.findOne({ email });
  if (existing) throw Object.assign(new Error('Email already registered.'), { statusCode: 409 });

  const verificationToken = crypto.randomBytes(32).toString('hex');
  const user = await User.create({
    name,
    email,
    passwordHash: password,
    role: role || 'client',
    verificationToken: crypto.createHash('sha256').update(verificationToken).digest('hex'),
    verificationTokenExpiry: Date.now() + 24 * 60 * 60 * 1000,
  });

  // Send verification email
  const verifyUrl = `${process.env.CLIENT_URL}/verify-email?token=${verificationToken}`;
  await sendEmail({
    to: email,
    subject: 'Verify your Student Freelance Marketplace account',
    html: `<h2>Welcome, ${name}!</h2><p>Please verify your email: <a href="${verifyUrl}">Verify Email</a></p>`,
  });

  return { id: user._id, name: user.name, email: user.email, role: user.role };
};

const login = async ({ email, password }, res) => {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) throw Object.assign(new Error('Invalid credentials.'), { statusCode: 401 });

  const isMatch = await user.comparePassword(password);
  if (!isMatch) throw Object.assign(new Error('Invalid credentials.'), { statusCode: 401 });

  if (!user.isActive) throw Object.assign(new Error('Account deactivated.'), { statusCode: 403 });

  const payload = { id: user._id, role: user.role };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  // Set refresh token in HttpOnly cookie
  res.cookie('refreshToken', refreshToken, COOKIE_OPTIONS);

  user.lastSeen = new Date();
  await user.save({ validateBeforeSave: false });

  return {
    accessToken,
    user: { id: user._id, name: user.name, email: user.email, role: user.role, avatar: user.avatar, isVerified: user.isVerified },
  };
};

const refreshTokens = async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (!token) throw Object.assign(new Error('No refresh token.'), { statusCode: 401 });

  const decoded = verifyRefreshToken(token);
  const user = await User.findById(decoded.id);
  if (!user || !user.isActive) throw Object.assign(new Error('User not found.'), { statusCode: 401 });

  const payload = { id: user._id, role: user.role };
  const accessToken = signAccessToken(payload);
  const newRefreshToken = signRefreshToken(payload);

  res.cookie('refreshToken', newRefreshToken, COOKIE_OPTIONS);
  return { accessToken };
};

const logout = (res) => {
  res.clearCookie('refreshToken', { httpOnly: true, sameSite: 'strict' });
};

const verifyEmail = async (token) => {
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({
    verificationToken: hashedToken,
    verificationTokenExpiry: { $gt: Date.now() },
  });

  if (!user) throw Object.assign(new Error('Invalid or expired verification token.'), { statusCode: 400 });

  user.isVerified = true;
  user.verificationToken = undefined;
  user.verificationTokenExpiry = undefined;
  await user.save({ validateBeforeSave: false });
  return user;
};

const forgotPassword = async (email) => {
  const user = await User.findOne({ email });
  if (!user) throw Object.assign(new Error('No account with that email.'), { statusCode: 404 });

  const resetToken = crypto.randomBytes(32).toString('hex');
  user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
  user.resetPasswordExpiry = Date.now() + 60 * 60 * 1000; // 1 hour
  await user.save({ validateBeforeSave: false });

  const resetUrl = `${process.env.CLIENT_URL}/reset-password?token=${resetToken}`;
  await sendEmail({
    to: email,
    subject: 'Password Reset Request',
    html: `<p>Reset your password: <a href="${resetUrl}">Reset Password</a>. Expires in 1 hour.</p>`,
  });
};

const resetPassword = async (token, newPassword) => {
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpiry: { $gt: Date.now() },
  }).select('+passwordHash');

  if (!user) throw Object.assign(new Error('Invalid or expired reset token.'), { statusCode: 400 });

  user.passwordHash = newPassword;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpiry = undefined;
  await user.save();
};

module.exports = { register, login, refreshTokens, logout, verifyEmail, forgotPassword, resetPassword };
