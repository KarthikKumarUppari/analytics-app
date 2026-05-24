import jwt from 'jsonwebtoken';
import logger from '../utils/logger.js';

/**
 * JWT Authentication Middleware
 *
 * Extracts a Bearer token from the Authorization header, verifies it
 * against JWT_SECRET, and attaches the decoded payload to `req.user`.
 *
 * Token format: "Bearer <token>"
 *
 * On failure:
 *  - Missing/malformed header → 401 (no token provided)
 *  - Expired token            → 401 (token expired)
 *  - Invalid signature        → 401 (invalid token)
 */
const authenticate = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.',
      });
    }

    // Extract token after "Bearer "
    const token = authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.',
      });
    }

    // Verify and decode — jwt.verify is synchronous but throws on failure
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Attach the decoded payload (id, email, role) to the request
    req.user = decoded;
    next();
  } catch (error) {
    // Differentiate between expired tokens and other JWT errors
    if (error.name === 'TokenExpiredError') {
      logger.debug('JWT expired for request');
      return res.status(401).json({
        success: false,
        message: 'Token has expired. Please refresh your token.',
        code: 'TOKEN_EXPIRED',
      });
    }

    if (error.name === 'JsonWebTokenError') {
      logger.warn(`Invalid JWT attempt: ${error.message}`);
      return res.status(401).json({
        success: false,
        message: 'Invalid token.',
      });
    }

    logger.error(`Auth middleware error: ${error.message}`);
    return res.status(500).json({
      success: false,
      message: 'Internal server error during authentication.',
    });
  }
};

export default authenticate;
