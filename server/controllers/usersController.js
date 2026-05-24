import User from '../models/User.js';
import Activity from '../models/Activity.js';
import { logAction } from '../services/auditService.js';
import logger from '../utils/logger.js';

/**
 * Users Controller
 *
 * CRUD operations for user management.
 *
 * Access control:
 *  - GET operations: any authenticated user
 *  - PUT/DELETE: admin only (enforced by authorize('admin') in routes)
 *
 * All mutations (update, delete) are recorded in the audit log
 * with before/after snapshots for compliance.
 */

/**
 * GET /api/users
 *
 * Paginated user list with optional search and role filter.
 * Query params: ?page=1&limit=10&search=john&role=admin
 */
export const getUsers = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build filter from query params
    const filter = {};

    // Text search across name and email
    if (req.query.search) {
      const searchRegex = new RegExp(req.query.search, 'i');
      filter.$or = [
        { name: searchRegex },
        { email: searchRegex },
      ];
    }

    // Role filter
    if (req.query.role) {
      filter.role = req.query.role;
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/users/:id
 *
 * Get a single user by ID.
 */
export const getUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    res.json({
      success: true,
      data: { user },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/users/:id
 *
 * Update a user's profile. Admin only.
 * Records before/after state in the audit log.
 */
export const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Get the current state for the audit log
    const previousUser = await User.findById(id).lean();
    if (!previousUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    // Apply updates (don't allow password changes through this endpoint)
    delete updates.password;

    const updatedUser = await User.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    ).lean();

    // Record the mutation in the audit log
    await logAction(
      req.user.id,
      'UPDATE',
      'User',
      id,
      previousUser,
      updatedUser
    );

    logger.info(`User updated: ${updatedUser.email} by admin ${req.user.id}`);

    res.json({
      success: true,
      message: 'User updated successfully.',
      data: { user: updatedUser },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/users/:id
 *
 * Soft-delete a user by setting isActive=false.
 * We never hard-delete users because their data is referenced by
 * transactions, activities, and audit logs.
 */
export const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Prevent self-deletion
    if (id === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own account.',
      });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    const previousState = user.toObject();

    // Soft delete
    user.isActive = false;
    await user.save();

    // Audit log
    await logAction(
      req.user.id,
      'DELETE',
      'User',
      id,
      previousState,
      { ...previousState, isActive: false }
    );

    logger.info(`User soft-deleted: ${user.email} by admin ${req.user.id}`);

    res.json({
      success: true,
      message: 'User deactivated successfully.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/users/:id/activity
 *
 * Returns the activity feed for a specific user.
 * Paginated with most recent first.
 */
export const getUserActivity = async (req, res, next) => {
  try {
    const { id } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    // Verify user exists
    const userExists = await User.exists({ _id: id });
    if (!userExists) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    const [activities, total] = await Promise.all([
      Activity.find({ userId: id })
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Activity.countDocuments({ userId: id }),
    ]);

    res.json({
      success: true,
      data: {
        activities,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};
