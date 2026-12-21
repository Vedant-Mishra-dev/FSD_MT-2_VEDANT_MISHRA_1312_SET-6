require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const postRoutes = require('./routes/postRoutes');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI;

// Middleware to parse incoming JSON request bodies
app.use(express.json());

// Basic health check route
app.get('/', (req, res) => {
  res.status(200).json({
    message: 'Blog API with Embedded Comments and Likes is running'
  });
});

// Mount blog post routes
app.use('/posts', postRoutes);

// Handle unknown routes (404)
app.use((req, res) => {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`
  });
});

// Global error handler (handles invalid JSON and unexpected server errors)
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: 'Invalid JSON format in request body'
    });
  }

  console.error('Server error:', err.message);
  return res.status(500).json({
    error: 'Internal server error'
  });
});

// Connect to MongoDB Atlas FIRST, then start the Express server
async function startServer() {
  if (!MONGODB_URI || MONGODB_URI.includes('<username>') || MONGODB_URI.includes('<password>')) {
    console.error(
      'ERROR: MONGODB_URI is missing or still contains placeholder values.\n' +
        'Copy .env.example to .env and add your real MongoDB Atlas connection string.'
    );
    process.exit(1);
  }

  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB Atlas successfully.');

    app.listen(PORT, () => {
      console.log(`Server is running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to connect to MongoDB Atlas:', err.message);
    process.exit(1);
  }
}

startServer();
