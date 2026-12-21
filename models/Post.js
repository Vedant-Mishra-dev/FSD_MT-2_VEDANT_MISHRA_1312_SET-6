const mongoose = require('mongoose');

// Embedded Comment Schema
// Because this schema is nested inside postSchema.comments,
// every comment is stored directly inside its parent Post document.
// Mongoose automatically assigns an _id to each embedded comment.
const commentSchema = new mongoose.Schema({
  user: {
    type: String,
    required: [true, 'Comment user is required'],
    trim: true
  },
  text: {
    type: String,
    required: [true, 'Comment text is required'],
    trim: true
  },
  date: {
    type: Date,
    default: Date.now
  }
});

// Post Schema
const postSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Post title is required'],
      trim: true
    },
    content: {
      type: String,
      required: [true, 'Post content is required'],
      trim: true
    },
    author: {
      type: String,
      required: [true, 'Post author is required'],
      trim: true
    },
    likes: {
      type: Number,
      default: 0,
      min: [0, 'Likes cannot be negative']
    },
    comments: {
      type: [commentSchema],
      default: []
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Post', postSchema);
