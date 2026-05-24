import { Router } from 'express';
import {
  getUsers,
  getUser,
  updateUser,
  deleteUser,
  getUserActivity,
} from '../controllers/usersController.js';
import authenticate from '../middleware/auth.js';
import authorize from '../middleware/rbac.js';
import validate from '../middleware/validate.js';
import { updateUserSchema } from '../utils/validators.js';

/**
 * User Routes
 *
 * GET    /api/users            - List users (authenticated)
 * GET    /api/users/:id        - Get user by ID (authenticated)
 * PUT    /api/users/:id        - Update user (admin only)
 * DELETE /api/users/:id        - Soft-delete user (admin only)
 * GET    /api/users/:id/activity - User activity feed (authenticated)
 */
const router = Router();

// All user routes require authentication
router.use(authenticate);

router.get('/', getUsers);
router.get('/:id', getUser);
router.put('/:id', authorize('admin'), validate(updateUserSchema), updateUser);
router.delete('/:id', authorize('admin'), deleteUser);
router.get('/:id/activity', getUserActivity);

export default router;
