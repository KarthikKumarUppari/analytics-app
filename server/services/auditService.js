import AuditLog from '../models/AuditLog.js';
import logger from '../utils/logger.js';

/**
 * Audit Service
 *
 * Provides a centralized API for recording and querying audit events.
 * Every data mutation (CREATE, UPDATE, DELETE) should call logAction()
 * to maintain a compliance-ready audit trail.
 *
 * Design decisions:
 *  - Fire-and-forget: logAction doesn't throw — audit failures should
 *    never block business operations. Errors are logged to Winston.
 *  - previousValue/newValue stored as Mixed — full document snapshots
 *    allow reconstructing state at any point in time.
 */

/**
 * Record an audit log entry.
 *
 * @param {string} userId    - ID of the user performing the action
 * @param {string} action    - Action type (e.g. 'CREATE', 'UPDATE', 'DELETE')
 * @param {string} entity    - Entity type (e.g. 'User', 'Transaction')
 * @param {string} entityId  - ID of the affected entity
 * @param {Object} prev      - Previous state of the entity (null for CREATE)
 * @param {Object} next      - New state of the entity (null for DELETE)
 */
export const logAction = async (userId, action, entity, entityId, prev = null, next = null) => {
  try {
    await AuditLog.create({
      userId,
      action,
      entity,
      entityId: String(entityId),
      previousValue: prev,
      newValue: next,
      timestamp: new Date(),
    });

    logger.debug(`Audit: ${action} on ${entity}:${entityId} by user ${userId}`);
  } catch (error) {
    // Log but don't throw — audit should never block business logic
    logger.error(`Failed to write audit log: ${error.message}`);
  }
};

/**
 * Query audit log entries with pagination and optional filters.
 *
 * @param {Object} filters - { userId, action, entity, startDate, endDate }
 * @param {number} page    - Page number (1-indexed)
 * @param {number} limit   - Results per page
 * @returns {{ logs: Array, pagination: Object }}
 */
export const getAuditLog = async (filters = {}, page = 1, limit = 20) => {
  const query = {};

  if (filters.userId) query.userId = filters.userId;
  if (filters.action) query.action = filters.action;
  if (filters.entity) query.entity = filters.entity;

  if (filters.startDate || filters.endDate) {
    query.timestamp = {};
    if (filters.startDate) query.timestamp.$gte = new Date(filters.startDate);
    if (filters.endDate) query.timestamp.$lte = new Date(filters.endDate);
  }

  const skip = (page - 1) * limit;

  const [logs, total] = await Promise.all([
    AuditLog.find(query)
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(limit)
      .populate('userId', 'name email')
      .lean(),
    AuditLog.countDocuments(query),
  ]);

  return {
    logs,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  };
};
