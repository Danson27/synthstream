const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  text: {
    type: String,
    required: true,
    maxlength: 1000
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const videoSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  description: {
    type: String,
    required: true,
    maxlength: 5000
  },
  creator: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  videoUrl: {
    type: String,
    required: true
  },
  thumbnailUrl: {
    type: String,
    default: ''
  },
  duration: {
    type: Number, // in seconds
    required: true
  },
  category: {
    type: String,
    required: true,
    enum: ['cinematic', 'animation', 'abstract', 'music', 'experimental', 'narrative']
  },
  aiTool: {
    type: String,
    required: true,
    enum: ['runway', 'pika', 'stable', 'luma', 'other']
  },
  tags: [{
    type: String,
    trim: true
  }],
  views: {
    type: Number,
    default: 0
  },
  likes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  dislikes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  comments: [commentSchema],
  qualityScore: {
    type: Number,
    default: 5.0,
    min: 0,
    max: 10
  },
  isApproved: {
    type: Boolean,
    default: false
  },
  isFeatured: {
    type: Boolean,
    default: false
  },
  watchTime: {
    type: Number, // total watch time in seconds
    default: 0
  },
  completionRate: {
    type: Number, // percentage of viewers who watched till end
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Index for searching and sorting
videoSchema.index({ title: 'text', description: 'text', tags: 'text' });
videoSchema.index({ createdAt: -1 });
videoSchema.index({ views: -1 });
videoSchema.index({ qualityScore: -1 });
videoSchema.index({ category: 1 });

// Virtual for like count
videoSchema.virtual('likeCount').get(function() {
  return this.likes.length;
});

// Virtual for dislike count
videoSchema.virtual('dislikeCount').get(function() {
  return this.dislikes.length;
});

// Virtual for comment count
videoSchema.virtual('commentCount').get(function() {
  return this.comments.length;
});

// Calculate quality score based on engagement
videoSchema.methods.updateQualityScore = function() {
  const baseScore = 5;
  const likeRatio = this.likes.length / Math.max(this.likes.length + this.dislikes.length, 1);
  const viewScore = Math.min(Math.log10(this.views + 1) / 2, 2);
  const completionScore = (this.completionRate / 100) * 2;
  const commentScore = Math.min(this.comments.length / 50, 1);
  
  this.qualityScore = Math.min(
    baseScore + (likeRatio * 2) + viewScore + completionScore + commentScore,
    10
  );
};

videoSchema.set('toJSON', { virtuals: true });
videoSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Video', videoSchema);
