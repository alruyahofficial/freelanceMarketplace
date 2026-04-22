const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const portfolioItemSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  imageUrl: String,
  link: String,
});

const userSchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Name is required'], trim: true, minlength: 2, maxlength: 50 },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
  },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['client', 'freelancer', 'admin'], default: 'client' },
  avatar: { type: String, default: '' },
  bio: { type: String, maxlength: 500 },
  skills: [{ type: String }],
  portfolio: [portfolioItemSchema],
  college: { type: String, trim: true },
  socialLinks: {
    linkedin: String,
    github: String,
    website: String,
  },
  rating: {
    avg: { type: Number, default: 0, min: 0, max: 5 },
    count: { type: Number, default: 0 },
  },
  wallet: {
    balance: { type: Number, default: 0 },
    currency: { type: String, default: 'INR' },
  },
  isVerified: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
  verificationToken: { type: String, select: false },
  verificationTokenExpiry: { type: Date, select: false },
  resetPasswordToken: { type: String, select: false },
  resetPasswordExpiry: { type: Date, select: false },
  lastSeen: { type: Date, default: Date.now },
}, { timestamps: true });

// Indexes
userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ role: 1 });
userSchema.index({ skills: 1 });
userSchema.index({ 'rating.avg': -1 });
userSchema.index({ name: 'text', bio: 'text' });

// Hash password before save
userSchema.pre('save', async function (next) {
  if (!this.isModified('passwordHash')) return next();
  this.passwordHash = await bcrypt.hash(this.passwordHash, 12);
  next();
});

// Compare password
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

// Public profile (remove sensitive fields)
userSchema.methods.toPublicProfile = function () {
  const obj = this.toObject();
  delete obj.passwordHash;
  delete obj.verificationToken;
  delete obj.resetPasswordToken;
  delete obj.wallet;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
