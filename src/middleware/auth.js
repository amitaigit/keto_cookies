const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Reads JWT_SECRET from environment variables and fails loudly if missing.
 */
function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('Missing JWT_SECRET in your .env file.');
  }
  return secret;
}

/**
 * Middleware that verifies the JWT sent in the Authorization header:
 *   Authorization: Bearer <token>
 * If valid, attaches the logged-in user document to `req.user`.
 */
async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required. Please log in.' });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({ error: 'Authentication token is missing.' });
    }

    const payload = jwt.verify(token, getJwtSecret());
    const user = await User.findById(payload.userId);

    if (!user) {
      return res.status(401).json({ error: 'User account no longer exists.' });
    }

    req.user = user;
    return next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Invalid or expired login token. Please log in again.' });
    }
    return next(error);
  }
}

/**
 * Middleware that ensures the logged-in user has the "admin" (bakery owner) role.
 * Must run after `requireAuth`.
 */
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only the bakery owner can perform this action.' });
  }
  return next();
}

module.exports = {
  getJwtSecret,
  requireAuth,
  requireAdmin,
};
