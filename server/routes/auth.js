import { Router } from 'express';
import { register, login, refreshToken, getMe } from '../controllers/authController.js';
import authenticate from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { registerSchema, loginSchema } from '../utils/validators.js';
import { authLimiter } from '../middleware/rateLimiter.js';

/**
 * Auth Routes
 *
 * POST /api/auth/register - Create account (rate-limited)
 * POST /api/auth/login    - Login (rate-limited)
 * POST /api/auth/refresh  - Refresh access token
 * GET  /api/auth/me       - Get current user profile (requires auth)
 */
const router = Router();

// Apply stricter rate limiting to auth endpoints
router.use(authLimiter);

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.post('/refresh', refreshToken);
router.get('/me', authenticate, getMe);

export default router;
