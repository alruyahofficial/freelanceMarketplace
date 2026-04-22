const mongoose = require('mongoose');

const packageSchema = new mongoose.Schema({
  name: { type: String, enum: ['basic', 'standard', 'premium'], required: true },
  description: { type: String, required: true, maxlength: 300 },
  price: { type: Number, required: true, min: 1 },
  deliveryDays: { type: Number, required: true, min: 1 },
  revisions: { type: Number, default: 1 },
  features: [String],
});

const gigSchema = new mongoose.Schema({
  freelancerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: [true, 'Gig title is required'], trim: true, minlength: 10, maxlength: 100 },
  description: { type: String, required: [true, 'Description is required'], minlength: 50, maxlength: 3000 },
  category: {
    type: String,
    required: true,
    enum: [
      'web-development', 'mobile-development', 'ui-ux-design', 'graphic-design',
      'content-writing', 'digital-marketing', 'video-editing', 'data-science',
      'photography', 'music-audio', 'other'
    ],
    index: true,
  },
  tags: { type: [String], validate: [arr => arr.length <= 10, 'Max 10 tags allowed'], index: true },
  packages: {
    type: [packageSchema],
    validate: [arr => arr.length >= 1, 'At least 1 package required'],
  },
  gallery: [String], // Cloudinary URLs
  requirements: { type: String, maxlength: 1000 }, // What freelancer needs from client
  status: { type: String, enum: ['active', 'paused', 'deleted'], default: 'active', index: true },
  stats: {
    views: { type: Number, default: 0 },
    orders: { type: Number, default: 0 },
    rating: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
}, { timestamps: true });

// Full-text search index
gigSchema.index({ title: 'text', description: 'text', tags: 'text' });
gigSchema.index({ category: 1, status: 1 });
gigSchema.index({ 'stats.rating': -1 });
gigSchema.index({ 'packages.price': 1 });

module.exports = mongoose.model('Gig', gigSchema);
