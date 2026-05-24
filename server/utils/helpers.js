import crypto from 'crypto';

/**
 * Utility / Helper Functions
 *
 * Pure functions used across services and controllers.
 * Kept framework-agnostic so they're easy to unit test.
 */

/**
 * Format a number as a USD currency string.
 * Uses Intl.NumberFormat for locale-aware formatting.
 *
 * @param {number} amount - Raw numeric amount
 * @returns {string} Formatted string, e.g. "$1,234.56"
 */
export const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

/**
 * Calculate the percentage change between two values.
 * Handles the edge case where the previous value is zero
 * (returns 100% if current > 0, 0% if both are 0).
 *
 * @param {number} current  - Current period value
 * @param {number} previous - Previous period value
 * @returns {number} Percentage change rounded to 2 decimal places
 */
export const calculatePercentageChange = (current, previous) => {
  if (previous === 0) {
    return current > 0 ? 100 : 0;
  }
  return Number((((current - previous) / previous) * 100).toFixed(2));
};

/**
 * Get a date range (startDate, endDate) for a named period.
 *
 * Periods:
 *  '7d'  → last 7 days
 *  '30d' → last 30 days
 *  '90d' → last 90 days (roughly 1 quarter)
 *  '1y'  → last 365 days
 *  'all' → from Jan 1 2020 to now (effectively "everything")
 *
 * @param {string} period - One of '7d','30d','90d','1y','all'
 * @returns {{ startDate: Date, endDate: Date }}
 */
export const getDateRange = (period) => {
  const endDate = new Date();
  let startDate;

  switch (period) {
    case '7d':
      startDate = new Date(endDate.getTime() - 7 * 24 * 60 * 60 * 1000);
      break;
    case '30d':
      startDate = new Date(endDate.getTime() - 30 * 24 * 60 * 60 * 1000);
      break;
    case '90d':
      startDate = new Date(endDate.getTime() - 90 * 24 * 60 * 60 * 1000);
      break;
    case '1y':
      startDate = new Date(endDate.getTime() - 365 * 24 * 60 * 60 * 1000);
      break;
    case 'all':
    default:
      startDate = new Date('2020-01-01');
      break;
  }

  return { startDate, endDate };
};

/**
 * Generate a short, URL-safe unique identifier.
 * Uses crypto.randomBytes for true randomness — suitable for
 * correlation IDs, temporary tokens, etc.
 *
 * @returns {string} 16-character hex string
 */
export const generateId = () => {
  return crypto.randomBytes(8).toString('hex');
};
