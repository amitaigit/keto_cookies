const multer = require('multer');
const { deleteLocalImageIfExists } = require('./upload');

/**
 * Central Express error handler.
 * Converts Multer, Mongoose, and custom errors into clean JSON responses.
 */
function errorHandler(err, req, res, _next) {
  // If a file was uploaded before validation or DB save failed, remove the orphan file
  if (req.file) {
    deleteLocalImageIfExists(`/uploads/${req.file.filename}`);
  }

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'Image is too large. Maximum size is 5 MB.' });
    }
    return res.status(400).json({ error: `File upload error: ${err.message}` });
  }

  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ error: messages.join(', ') });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ error: `Invalid ${err.path}: ${err.value}` });
  }

  const statusCode = err.statusCode || 500;
  if (statusCode >= 500) {
    console.error('Unexpected server error:', err);
  }

  return res.status(statusCode).json({
    error: err.message || 'Internal server error',
  });
}

module.exports = errorHandler;
