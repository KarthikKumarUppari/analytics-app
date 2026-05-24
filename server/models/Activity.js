import mongoose from 'mongoose';

/**
 * Activity Model
 * 
 * Tracks user actions within the application for the activity feed
 * and heatmap visualization. Unlike AuditLog (which is for data mutations),
 * Activity captures all interactions: page views, searches, exports, etc.
 * 
 * Used by:
 * - Dashboard heatmap (activity by day-of-week and hour)
 * - User activity feed
 * - Usage analytics
 */
const activitySchema = new mongoose.Schema({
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
  resource: {
    type: String,
    trim: true,
  },
  details: {
    type: String,
  },
  ipAddress: {
    type: String,
  },
  userAgent: {
    type: String,
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

// Compound index for querying a specific user's activity in time order
activitySchema.index({ userId: 1, timestamp: -1 });

const Activity = mongoose.model('Activity', activitySchema);

export default Activity;
