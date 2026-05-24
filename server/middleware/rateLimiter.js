import rateLimit from 'express-rate-limit';

/**
 * Rate Limiters
 *
 * Two tiers of rate limiting to protect the API:
 *
 * 1. generalLimiter (100 req / 15 min)
 *    Applied globally to all routes. Prevents excessive usage
 *    from any single IP. Generous enough for normal dashboard polling.
 *
 * 2. authLimiter (20 req / 15 min)
 *    Applied specifically to /api/auth routes. More restrictive
 *    because auth endpoints are prime targets for brute-force attacks.
 *
 * Both use the standardHeaders option to send RateLimit-* headers
 * so clients can implement backoff logic.
 */

export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  standardHeaders: true,   // Return rate limit info in RateLimit-* headers
  legacyHeaders: false,     // Disable X-RateLimit-* headers
  message: {
    success: false,
    message: 'Too many requests from this IP. Please try again after 15 minutes.',
  },
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again after 15 minutes.',
  },
});
