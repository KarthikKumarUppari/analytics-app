import mongoose from 'mongoose';

/**
 * AuditLog Model
 * 
 * Immutable audit trail for data-mutating operations.
 * Captures who did what, when, and the before/after state.
 * 
 * Unlike Activity (which tracks navigation and reads),
 * AuditLog specifically records CREATE, UPDATE, DELETE operations
 * on business entities for compliance and debugging.
 * 
 * Design decision: previousValue and newValue use Mixed type
 * to store arbitrary document snapshots without schema constraints.
 */
const auditLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true,
  },
  action: {
    type: String,
    required: [true, 'Action is required'],
    trim: true,
  },
  entity: {
    type: String,
    trim: true,
  },
  entityId: {
    type: String,
  },
  previousValue: {
    type: mongoose.Schema.Types.Mixed,
  },
  newValue: {
    type: mongoose.Schema.Types.Mixed,
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

const AuditLog = mongoose.model('AuditLog', auditLogSchema);

export default AuditLog;
