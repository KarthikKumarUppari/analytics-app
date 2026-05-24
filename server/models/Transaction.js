import mongoose from 'mongoose';

/**
 * Transaction Model
 * 
 * Represents a financial transaction in the analytics system.
 * This is the primary data source for revenue analytics, category breakdowns,
 * regional performance, and trend analysis.
 * 
 * Indexes are placed on fields used frequently in aggregation pipelines:
 * - timestamp: for date-range filtering (most queries)
 * - region: for regional performance breakdowns
 * - category: for category-based analytics
 * - status: for filtering completed vs pending transactions
 */
const transactionSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: {
      values: ['sale', 'refund', 'subscription'],
      message: '{VALUE} is not a valid transaction type',
    },
    required: [true, 'Transaction type is required'],
  },
  amount: {
    type: Number,
    required: [true, 'Transaction amount is required'],
    min: [0, 'Amount cannot be negative'],
  },
  currency: {
    type: String,
    default: 'USD',
    uppercase: true,
  },
  customer: {
    name: { type: String },
    email: { type: String },
    region: { type: String },
  },
  product: {
    type: String,
  },
  category: {
    type: String,
    enum: {
      values: ['Electronics', 'Clothing', 'Food', 'Software', 'Services', 'Other'],
      message: '{VALUE} is not a valid category',
    },
  },
  region: {
    type: String,
    enum: {
      values: ['North America', 'Europe', 'Asia Pacific', 'Latin America', 'Middle East', 'Africa'],
      message: '{VALUE} is not a valid region',
    },
  },
  status: {
    type: String,
    enum: {
      values: ['completed', 'pending', 'failed', 'refunded'],
      message: '{VALUE} is not a valid status',
    },
    default: 'completed',
  },
  paymentMethod: {
    type: String,
    enum: {
      values: ['credit_card', 'debit_card', 'paypal', 'bank_transfer', 'crypto'],
      message: '{VALUE} is not a valid payment method',
    },
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

// Compound indexes for common aggregation query patterns
// These dramatically speed up filtered aggregation pipelines
transactionSchema.index({ timestamp: -1, status: 1 });
transactionSchema.index({ region: 1, timestamp: -1 });
transactionSchema.index({ category: 1, timestamp: -1 });
transactionSchema.index({ status: 1, timestamp: -1 });

const Transaction = mongoose.model('Transaction', transactionSchema);

export default Transaction;
