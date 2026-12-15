const express = require('express');
const cors = require('cors');
const { UPLOADS_DIR } = require('./middleware/upload');
const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Allow requests from the frontend (configured in .env)
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || '*',
  })
);

// Parse JSON request bodies
app.use(express.json());

// Serve uploaded product images publicly at /uploads/<filename>
app.use('/uploads', express.static(UPLOADS_DIR));

// Simple health check route to verify the server is running
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', message: 'Keto Cookies API is running' });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);

// Handle unknown routes cleanly
app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Central error handler (must be last)
app.use(errorHandler);

module.exports = app;
