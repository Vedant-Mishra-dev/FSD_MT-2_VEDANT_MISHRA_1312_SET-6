const express = require('express');
const mongoose = require('mongoose');
const Post = require('../models/Post');

const router = express.Router();

// Helper function to validate MongoDB ObjectIds (strict 24-character hex string)
function isValidObjectId(id) {
  return /^[a-fA-F0-9]{24}$/.test(id) && mongoose.Types.ObjectId.isValid(id);
}

// Helper function to escape special regex characters in search text
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Helper function to format Mongoose validation errors cleanly
function handleMongooseError(err, res, next) {
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      error: 'Validation failed',
      details: messages
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      error: `Invalid ID format for field '${err.path}'`
    });
  }

  return next(err);
}

// 1. POST /posts - Create a new blog post
router.post('/', async (req, res, next) => {
  try {
    const { title, content, author } = req.body || {};

    const newPost = new Post({
      title,
      content,
      author
    });

    const savedPost = await newPost.save();

    return res.status(201).json({
      message: 'Post created successfully',
      post: savedPost
    });
  } catch (err) {
    return handleMongooseError(err, res, next);
  }
});

// 2. GET /posts - List all posts sorted by likes in descending order
router.get('/', async (req, res, next) => {
  try {
    const posts = await Post.find().sort({ likes: -1 });

    return res.status(200).json({
      count: posts.length,
      posts
    });
  } catch (err) {
    return handleMongooseError(err, res, next);
  }
});

// 6. GET /posts/search?text=keyword - Case-insensitive search in title or content
// NOTE: Defined before /:id routes so Express does not treat "search" as a post ID.
router.get('/search', async (req, res, next) => {
  try {
    const searchText = typeof req.query.text === 'string' ? req.query.text.trim() : '';

    if (!searchText) {
      return res.status(400).json({
        error: 'Query parameter "text" is required (example: /posts/search?text=node)'
      });
    }

    const regex = new RegExp(escapeRegex(searchText), 'i');

    const posts = await Post.find({
      $or: [{ title: regex }, { content: regex }]
    }).sort({ likes: -1 });

    return res.status(200).json({
      query: searchText,
      count: posts.length,
      posts
    });
  } catch (err) {
    return handleMongooseError(err, res, next);
  }
});

// 3. POST /posts/:id/comments - Add an embedded comment to a post
router.post('/:id/comments', async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        error: 'Invalid post ID format'
      });
    }

    const { user, text } = req.body || {};

    if (typeof user !== 'string' || !user.trim() || typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({
        error: 'Both "user" and "text" fields are required for a comment'
      });
    }

    const post = await Post.findById(id);

    if (!post) {
      return res.status(404).json({
        error: 'Post not found'
      });
    }

    post.comments.push({
      user: user.trim(),
      text: text.trim()
    });

    await post.save();

    const addedComment = post.comments[post.comments.length - 1];

    return res.status(201).json({
      message: 'Comment added successfully',
      comment: addedComment,
      post
    });
  } catch (err) {
    return handleMongooseError(err, res, next);
  }
});

// 4. PATCH /posts/:id/like - Increment the likes count by 1
router.patch('/:id/like', async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        error: 'Invalid post ID format'
      });
    }

    const updatedPost = await Post.findByIdAndUpdate(
      id,
      { $inc: { likes: 1 } },
      { returnDocument: 'after', runValidators: true }
    );

    if (!updatedPost) {
      return res.status(404).json({
        error: 'Post not found'
      });
    }

    return res.status(200).json({
      message: 'Post liked successfully',
      likes: updatedPost.likes,
      post: updatedPost
    });
  } catch (err) {
    return handleMongooseError(err, res, next);
  }
});

// 5. DELETE /posts/:id/comments/:commentId - Delete a specific embedded comment
router.delete('/:id/comments/:commentId', async (req, res, next) => {
  try {
    const { id, commentId } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        error: 'Invalid post ID format'
      });
    }

    if (!isValidObjectId(commentId)) {
      return res.status(400).json({
        error: 'Invalid comment ID format'
      });
    }

    const post = await Post.findById(id);

    if (!post) {
      return res.status(404).json({
        error: 'Post not found'
      });
    }

    const comment = post.comments.id(commentId);

    if (!comment) {
      return res.status(404).json({
        error: 'Comment not found in this post'
      });
    }

    comment.deleteOne();
    await post.save();

    return res.status(200).json({
      message: 'Comment deleted successfully',
      post
    });
  } catch (err) {
    return handleMongooseError(err, res, next);
  }
});

module.exports = router;
