const express = require('express');
const router = express.Router();
const Video = require('../models/Video');
const User = require('../models/User');
const { auth, optionalAuth } = require('../middleware/auth');
const upload = require('../middleware/upload');
const fs = require('fs');
const path = require('path');

// Upload video
router.post('/upload', auth, upload.fields([
  { name: 'video', maxCount: 1 },
  { name: 'thumbnail', maxCount: 1 }
]), async (req, res) => {
  try {
    const { title, description, category, aiTool, tags, duration } = req.body;

    if (!req.files || !req.files.video) {
      return res.status(400).json({ message: 'Please upload a video file' });
    }

    const videoFile = req.files.video[0];
    const thumbnailFile = req.files.thumbnail ? req.files.thumbnail[0] : null;

    // Create video document
    const video = new Video({
      title,
      description,
      creator: req.userId,
      videoUrl: `/uploads/videos/${videoFile.filename}`,
      thumbnailUrl: thumbnailFile ? `/uploads/thumbnails/${thumbnailFile.filename}` : '',
      duration: parseInt(duration) || 0,
      category,
      aiTool,
      tags: tags ? JSON.parse(tags) : [],
      isApproved: true // Auto-approve for now, you can add review logic
    });

    await video.save();

    res.status(201).json({
      message: 'Video uploaded successfully',
      video
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ message: 'Server error during upload' });
  }
});

// Get all videos with filters
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { 
      category, 
      search, 
      sort = 'recent', 
      page = 1, 
      limit = 20,
      creator
    } = req.query;

    const query = { isApproved: true };

    // Filter by category
    if (category && category !== 'all') {
      query.category = category;
    }

    // Filter by creator
    if (creator) {
      query.creator = creator;
    }

    // Search
    if (search) {
      query.$text = { $search: search };
    }

    // Sorting
    let sortOption = {};
    switch (sort) {
      case 'recent':
        sortOption = { createdAt: -1 };
        break;
      case 'popular':
        sortOption = { views: -1 };
        break;
      case 'topRated':
        sortOption = { qualityScore: -1 };
        break;
      case 'trending':
        // Trending: high engagement in last 7 days
        sortOption = { views: -1, createdAt: -1 };
        break;
      default:
        sortOption = { createdAt: -1 };
    }

    const videos = await Video.find(query)
      .sort(sortOption)
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit))
      .populate('creator', 'username displayName avatar')
      .lean();

    // Add user interaction data if authenticated
    if (req.userId) {
      videos.forEach(video => {
        video.isLiked = video.likes.some(id => id.toString() === req.userId);
        video.isDisliked = video.dislikes.some(id => id.toString() === req.userId);
      });
    }

    const total = await Video.countDocuments(query);

    res.json({
      videos,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Get videos error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get single video
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const video = await Video.findById(req.params.id)
      .populate('creator', 'username displayName avatar followers')
      .populate('comments.user', 'username displayName avatar')
      .lean();

    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }

    // Increment view count
    await Video.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } });
    video.views += 1;

    // Add user interaction data if authenticated
    if (req.userId) {
      video.isLiked = video.likes.some(id => id.toString() === req.userId);
      video.isDisliked = video.dislikes.some(id => id.toString() === req.userId);
      video.isFollowingCreator = video.creator.followers.some(
        id => id.toString() === req.userId
      );
    }

    res.json({ video });
  } catch (error) {
    console.error('Get video error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Stream video
router.get('/:id/stream', async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }

    const videoPath = path.join(__dirname, '../../', video.videoUrl);
    
    if (!fs.existsSync(videoPath)) {
      return res.status(404).json({ message: 'Video file not found' });
    }

    const stat = fs.statSync(videoPath);
    const fileSize = stat.size;
    const range = req.headers.range;

    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunksize = (end - start) + 1;
      const file = fs.createReadStream(videoPath, { start, end });
      const head = {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunksize,
        'Content-Type': 'video/mp4',
      };

      res.writeHead(206, head);
      file.pipe(res);
    } else {
      const head = {
        'Content-Length': fileSize,
        'Content-Type': 'video/mp4',
      };
      res.writeHead(200, head);
      fs.createReadStream(videoPath).pipe(res);
    }
  } catch (error) {
    console.error('Stream error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Like video
router.post('/:id/like', auth, async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }

    // Remove from dislikes if present
    video.dislikes = video.dislikes.filter(id => id.toString() !== req.userId);

    // Toggle like
    const likeIndex = video.likes.findIndex(id => id.toString() === req.userId);
    if (likeIndex > -1) {
      video.likes.splice(likeIndex, 1);
    } else {
      video.likes.push(req.userId);
      
      // Add to user's liked videos
      await User.findByIdAndUpdate(req.userId, {
        $addToSet: { likedVideos: video._id }
      });
    }

    video.updateQualityScore();
    await video.save();

    res.json({ 
      message: 'Like updated',
      likes: video.likes.length,
      dislikes: video.dislikes.length,
      qualityScore: video.qualityScore
    });
  } catch (error) {
    console.error('Like error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Dislike video
router.post('/:id/dislike', auth, async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }

    // Remove from likes if present
    video.likes = video.likes.filter(id => id.toString() !== req.userId);
    
    // Remove from user's liked videos
    await User.findByIdAndUpdate(req.userId, {
      $pull: { likedVideos: video._id }
    });

    // Toggle dislike
    const dislikeIndex = video.dislikes.findIndex(id => id.toString() === req.userId);
    if (dislikeIndex > -1) {
      video.dislikes.splice(dislikeIndex, 1);
    } else {
      video.dislikes.push(req.userId);
    }

    video.updateQualityScore();
    await video.save();

    res.json({ 
      message: 'Dislike updated',
      likes: video.likes.length,
      dislikes: video.dislikes.length,
      qualityScore: video.qualityScore
    });
  } catch (error) {
    console.error('Dislike error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Add comment
router.post('/:id/comment', auth, async (req, res) => {
  try {
    const { text } = req.body;
    
    if (!text || text.trim().length === 0) {
      return res.status(400).json({ message: 'Comment text is required' });
    }

    const video = await Video.findById(req.params.id);
    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }

    const comment = {
      user: req.userId,
      text: text.trim(),
      createdAt: new Date()
    };

    video.comments.push(comment);
    video.updateQualityScore();
    await video.save();

    // Populate the new comment's user data
    await video.populate('comments.user', 'username displayName avatar');

    res.status(201).json({
      message: 'Comment added',
      comment: video.comments[video.comments.length - 1]
    });
  } catch (error) {
    console.error('Comment error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete comment
router.delete('/:videoId/comment/:commentId', auth, async (req, res) => {
  try {
    const video = await Video.findById(req.params.videoId);
    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }

    const comment = video.comments.id(req.params.commentId);
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    // Check if user owns the comment or the video
    if (comment.user.toString() !== req.userId && video.creator.toString() !== req.userId) {
      return res.status(403).json({ message: 'Not authorized to delete this comment' });
    }

    comment.remove();
    await video.save();

    res.json({ message: 'Comment deleted' });
  } catch (error) {
    console.error('Delete comment error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update watch progress
router.post('/:id/watch-progress', auth, async (req, res) => {
  try {
    const { watchTime, completed } = req.body;
    const video = await Video.findById(req.params.id);
    
    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }

    // Update total watch time
    video.watchTime += watchTime || 0;

    // Update completion rate
    if (completed) {
      const currentCompletions = Math.round((video.completionRate * video.views) / 100);
      video.completionRate = ((currentCompletions + 1) / video.views) * 100;
    }

    video.updateQualityScore();
    await video.save();

    res.json({ message: 'Watch progress updated' });
  } catch (error) {
    console.error('Watch progress error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete video
router.delete('/:id', auth, async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    
    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }

    // Check if user owns the video
    if (video.creator.toString() !== req.userId) {
      return res.status(403).json({ message: 'Not authorized to delete this video' });
    }

    // Delete video file
    const videoPath = path.join(__dirname, '../../', video.videoUrl);
    if (fs.existsSync(videoPath)) {
      fs.unlinkSync(videoPath);
    }

    // Delete thumbnail if exists
    if (video.thumbnailUrl) {
      const thumbnailPath = path.join(__dirname, '../../', video.thumbnailUrl);
      if (fs.existsSync(thumbnailPath)) {
        fs.unlinkSync(thumbnailPath);
      }
    }

    await video.remove();

    res.json({ message: 'Video deleted successfully' });
  } catch (error) {
    console.error('Delete video error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
