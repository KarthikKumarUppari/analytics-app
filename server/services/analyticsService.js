import Transaction from '../models/Transaction.js';
import User from '../models/User.js';
import Activity from '../models/Activity.js';
import cacheService from './cacheService.js';
import { getDateRange, calculatePercentageChange } from '../utils/helpers.js';
import logger from '../utils/logger.js';

/**
 * Analytics Service
 *
 * Core analytics engine. ALL calculations happen inside MongoDB
 * aggregation pipelines — we never pull raw documents into Node.js
 * memory for processing. This is critical for performance at scale.
 *
 * Every public method:
 *  1. Checks the in-memory cache first (5 min TTL)
 *  2. Builds a MongoDB aggregation pipeline with date/region/category filters
 *  3. Caches the result before returning
 *
 * Filter parameters (all optional):
 *  - period: '7d','30d','90d','1y','all'
 *  - startDate / endDate: explicit date range (overrides period)
 *  - region: geographic filter
 *  - category: product category filter
 */

// ─── Helpers ──────────────────────────────────────────────────

/**
 * Build the $match stage filter object from the common filter params.
 * Used by nearly every aggregation pipeline in this service.
 */
const buildMatchFilter = (filters = {}) => {
  const { period = '30d', startDate, endDate, region, category } = filters;
  const match = {};

  // Date range — explicit dates take priority over named period
  if (startDate && endDate) {
    match.timestamp = {
      $gte: new Date(startDate),
      $lte: new Date(endDate),
    };
  } else {
    const range = getDateRange(period);
    match.timestamp = {
      $gte: range.startDate,
      $lte: range.endDate,
    };
  }

  if (region) match.region = region;
  if (category) match.category = category;

  return match;
};

/**
 * Build a cache key from the method name and filter params.
 * Ensures different filter combinations don't collide.
 */
const cacheKey = (method, filters = {}) => {
  return `analytics:${method}:${JSON.stringify(filters)}`;
};

// Cache TTL: 5 minutes
const CACHE_TTL = 5 * 60 * 1000;

// ─── Service Methods ──────────────────────────────────────────

/**
 * Dashboard Summary Statistics
 *
 * Returns the four "hero" KPIs for the dashboard header:
 *  - Total Revenue (sum of completed transactions)
 *  - Total Orders (count of completed transactions)
 *  - Total Users (count of active users)
 *  - Conversion Rate (completed / total transactions * 100)
 *
 * Also calculates the PREVIOUS period's values for each metric
 * so the frontend can show growth/decline percentages.
 *
 * The "previous period" is the same duration, shifted back in time.
 * E.g., if period='30d', current = last 30 days, previous = 31–60 days ago.
 */
export const getDashboardStats = async (filters = {}) => {
  const key = cacheKey('dashboard', filters);
  const cached = cacheService.get(key);
  if (cached) return cached;

  const { period = '30d', startDate, endDate, region, category } = filters;

  // Current period date range
  let currentStart, currentEnd;
  if (startDate && endDate) {
    currentStart = new Date(startDate);
    currentEnd = new Date(endDate);
  } else {
    const range = getDateRange(period);
    currentStart = range.startDate;
    currentEnd = range.endDate;
  }

  // Previous period: same duration, shifted back
  const duration = currentEnd.getTime() - currentStart.getTime();
  const previousStart = new Date(currentStart.getTime() - duration);
  const previousEnd = new Date(currentStart.getTime());

  // Build base filter conditions (region, category) to reuse
  const extraMatch = {};
  if (region) extraMatch.region = region;
  if (category) extraMatch.category = category;

  // Run current and previous period aggregations in parallel
  const [currentStats, previousStats, totalUsers] = await Promise.all([
    // Current period revenue + order count
    Transaction.aggregate([
      {
        $match: {
          timestamp: { $gte: currentStart, $lte: currentEnd },
          ...extraMatch,
        },
      },
      {
        $group: {
          _id: null,
          totalRevenue: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, '$amount', 0] },
          },
          totalOrders: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
          },
          totalTransactions: { $sum: 1 },
          completedTransactions: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
          },
        },
      },
    ]),

    // Previous period revenue + order count (for comparison)
    Transaction.aggregate([
      {
        $match: {
          timestamp: { $gte: previousStart, $lte: previousEnd },
          ...extraMatch,
        },
      },
      {
        $group: {
          _id: null,
          totalRevenue: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, '$amount', 0] },
          },
          totalOrders: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
          },
          totalTransactions: { $sum: 1 },
        },
      },
    ]),

    // Total active users
    User.countDocuments({ isActive: true }),
  ]);

  const current = currentStats[0] || { totalRevenue: 0, totalOrders: 0, totalTransactions: 0, completedTransactions: 0 };
  const previous = previousStats[0] || { totalRevenue: 0, totalOrders: 0, totalTransactions: 0 };

  const conversionRate = current.totalTransactions > 0
    ? Number(((current.completedTransactions / current.totalTransactions) * 100).toFixed(2))
    : 0;

  const result = {
    totalRevenue: current.totalRevenue,
    totalOrders: current.totalOrders,
    totalUsers,
    conversionRate,
    // Growth percentages vs previous period
    revenueGrowth: calculatePercentageChange(current.totalRevenue, previous.totalRevenue),
    ordersGrowth: calculatePercentageChange(current.totalOrders, previous.totalOrders),
    // Previous period raw values (useful for sparklines)
    previousRevenue: previous.totalRevenue,
    previousOrders: previous.totalOrders,
  };

  cacheService.set(key, result, CACHE_TTL);
  return result;
};

/**
 * Revenue Over Time
 *
 * Groups revenue by time bucket (day, week, or month) for chart rendering.
 * The bucket size is chosen automatically based on the time range:
 *  - 7d  → daily
 *  - 30d → daily
 *  - 90d → weekly
 *  - 1y  → monthly
 *  - all → monthly
 */
export const getRevenueOverTime = async (period = '30d', filters = {}) => {
  const key = cacheKey('revenue', { period, ...filters });
  const cached = cacheService.get(key);
  if (cached) return cached;

  const match = buildMatchFilter({ period, ...filters });

  // Choose grouping granularity based on period
  let dateGroup;
  if (['7d', '30d'].includes(period)) {
    // Group by day
    dateGroup = {
      year: { $year: '$timestamp' },
      month: { $month: '$timestamp' },
      day: { $dayOfMonth: '$timestamp' },
    };
  } else if (period === '90d') {
    // Group by ISO week
    dateGroup = {
      year: { $isoWeekYear: '$timestamp' },
      week: { $isoWeek: '$timestamp' },
    };
  } else {
    // Group by month
    dateGroup = {
      year: { $year: '$timestamp' },
      month: { $month: '$timestamp' },
    };
  }

  const result = await Transaction.aggregate([
    { $match: { ...match, status: 'completed' } },
    {
      $group: {
        _id: dateGroup,
        revenue: { $sum: '$amount' },
        orders: { $sum: 1 },
        avgOrderValue: { $avg: '$amount' },
      },
    },
    { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1, '_id.week': 1 } },
    {
      $project: {
        _id: 0,
        date: '$_id',
        revenue: { $round: ['$revenue', 2] },
        orders: 1,
        avgOrderValue: { $round: ['$avgOrderValue', 2] },
      },
    },
  ]);

  cacheService.set(key, result, CACHE_TTL);
  return result;
};

/**
 * Sales by Category
 *
 * Breaks down revenue and order count by product category.
 * Also calculates each category's percentage of total revenue
 * to power pie/donut charts on the frontend.
 */
export const getSalesByCategory = async (filters = {}) => {
  const key = cacheKey('categories', filters);
  const cached = cacheService.get(key);
  if (cached) return cached;

  const match = buildMatchFilter(filters);

  const result = await Transaction.aggregate([
    { $match: { ...match, status: 'completed' } },
    {
      $group: {
        _id: '$category',
        totalAmount: { $sum: '$amount' },
        count: { $sum: 1 },
        avgAmount: { $avg: '$amount' },
      },
    },
    { $sort: { totalAmount: -1 } },
    {
      // Calculate percentage of total across all categories
      $group: {
        _id: null,
        categories: {
          $push: {
            category: '$_id',
            totalAmount: { $round: ['$totalAmount', 2] },
            count: '$count',
            avgAmount: { $round: ['$avgAmount', 2] },
          },
        },
        grandTotal: { $sum: '$totalAmount' },
      },
    },
    { $unwind: '$categories' },
    {
      $project: {
        _id: 0,
        category: '$categories.category',
        totalAmount: '$categories.totalAmount',
        count: '$categories.count',
        avgAmount: '$categories.avgAmount',
        percentage: {
          $round: [
            { $multiply: [{ $divide: ['$categories.totalAmount', '$grandTotal'] }, 100] },
            2,
          ],
        },
      },
    },
    { $sort: { totalAmount: -1 } },
  ]);

  cacheService.set(key, result, CACHE_TTL);
  return result;
};

/**
 * Top Products
 *
 * Ranks products by total revenue from completed transactions.
 * Joins with the Transaction collection using product name matching.
 */
export const getTopProducts = async (limit = 10, filters = {}) => {
  const key = cacheKey('products', { limit, ...filters });
  const cached = cacheService.get(key);
  if (cached) return cached;

  const match = buildMatchFilter(filters);

  const result = await Transaction.aggregate([
    { $match: { ...match, status: 'completed' } },
    {
      $group: {
        _id: '$product',
        totalRevenue: { $sum: '$amount' },
        totalSales: { $sum: 1 },
        avgPrice: { $avg: '$amount' },
        category: { $first: '$category' },
      },
    },
    { $sort: { totalRevenue: -1 } },
    { $limit: limit },
    {
      $project: {
        _id: 0,
        name: '$_id',
        totalRevenue: { $round: ['$totalRevenue', 2] },
        totalSales: 1,
        avgPrice: { $round: ['$avgPrice', 2] },
        category: 1,
      },
    },
  ]);

  cacheService.set(key, result, CACHE_TTL);
  return result;
};

/**
 * Regional Performance
 *
 * Revenue and order metrics broken down by geographic region.
 * Powers the world-map / bar chart visualization.
 */
export const getRegionalPerformance = async (filters = {}) => {
  const key = cacheKey('regions', filters);
  const cached = cacheService.get(key);
  if (cached) return cached;

  const match = buildMatchFilter(filters);

  const result = await Transaction.aggregate([
    { $match: { ...match, status: 'completed' } },
    {
      $group: {
        _id: '$region',
        revenue: { $sum: '$amount' },
        orders: { $sum: 1 },
        avgOrderValue: { $avg: '$amount' },
      },
    },
    { $sort: { revenue: -1 } },
    {
      // Calculate percentage of total
      $group: {
        _id: null,
        regions: {
          $push: {
            region: '$_id',
            revenue: { $round: ['$revenue', 2] },
            orders: '$orders',
            avgOrderValue: { $round: ['$avgOrderValue', 2] },
          },
        },
        totalRevenue: { $sum: '$revenue' },
      },
    },
    { $unwind: '$regions' },
    {
      $project: {
        _id: 0,
        region: '$regions.region',
        revenue: '$regions.revenue',
        orders: '$regions.orders',
        avgOrderValue: '$regions.avgOrderValue',
        percentage: {
          $round: [
            { $multiply: [{ $divide: ['$regions.revenue', '$totalRevenue'] }, 100] },
            2,
          ],
        },
      },
    },
    { $sort: { revenue: -1 } },
  ]);

  cacheService.set(key, result, CACHE_TTL);
  return result;
};

/**
 * User Growth Over Time
 *
 * Counts new user registrations per time bucket.
 * Uses User.createdAt from the timestamps option.
 */
export const getUserGrowth = async (period = '30d') => {
  const key = cacheKey('userGrowth', { period });
  const cached = cacheService.get(key);
  if (cached) return cached;

  const { startDate, endDate } = getDateRange(period);

  // Choose grouping based on period length
  let dateGroup;
  if (['7d', '30d'].includes(period)) {
    dateGroup = {
      year: { $year: '$createdAt' },
      month: { $month: '$createdAt' },
      day: { $dayOfMonth: '$createdAt' },
    };
  } else {
    dateGroup = {
      year: { $year: '$createdAt' },
      month: { $month: '$createdAt' },
    };
  }

  const result = await User.aggregate([
    { $match: { createdAt: { $gte: startDate, $lte: endDate } } },
    {
      $group: {
        _id: dateGroup,
        count: { $sum: 1 },
      },
    },
    { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } },
    {
      $project: {
        _id: 0,
        date: '$_id',
        count: 1,
      },
    },
  ]);

  cacheService.set(key, result, CACHE_TTL);
  return result;
};

/**
 * Recent Transactions (Paginated)
 *
 * Returns the latest transactions with pagination metadata.
 * Uses $facet to get both the data page and total count in one query.
 */
export const getRecentTransactions = async (page = 1, limit = 10) => {
  const key = cacheKey('transactions', { page, limit });
  const cached = cacheService.get(key);
  if (cached) return cached;

  const skip = (page - 1) * limit;

  const result = await Transaction.aggregate([
    { $sort: { timestamp: -1 } },
    {
      $facet: {
        // Data page
        transactions: [
          { $skip: skip },
          { $limit: limit },
          {
            $project: {
              _id: 1,
              type: 1,
              amount: 1,
              currency: 1,
              customer: 1,
              product: 1,
              category: 1,
              region: 1,
              status: 1,
              paymentMethod: 1,
              timestamp: 1,
            },
          },
        ],
        // Total count (for pagination metadata)
        total: [{ $count: 'count' }],
      },
    },
  ]);

  const transactions = result[0].transactions;
  const total = result[0].total[0]?.count || 0;

  const data = {
    transactions,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  };

  cacheService.set(key, data, CACHE_TTL);
  return data;
};

/**
 * Key Performance Indicators (KPIs)
 *
 * Calculates business KPIs:
 *  - MRR (Monthly Recurring Revenue): revenue from subscriptions this month
 *  - ARPU (Average Revenue Per User): total revenue / active users
 *  - Average Order Value: mean completed transaction amount
 *  - Retention Rate: estimated from repeat customer ratio
 */
export const getKPIs = async (filters = {}) => {
  const key = cacheKey('kpis', filters);
  const cached = cacheService.get(key);
  if (cached) return cached;

  const match = buildMatchFilter(filters);

  const [revenueStats, subscriptionRevenue, activeUsers, uniqueCustomers] = await Promise.all([
    // Overall revenue stats
    Transaction.aggregate([
      { $match: { ...match, status: 'completed' } },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$amount' },
          totalOrders: { $sum: 1 },
          avgOrderValue: { $avg: '$amount' },
        },
      },
    ]),

    // MRR from subscription transactions in the current month
    Transaction.aggregate([
      {
        $match: {
          type: 'subscription',
          status: 'completed',
          timestamp: {
            $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
          },
        },
      },
      { $group: { _id: null, mrr: { $sum: '$amount' } } },
    ]),

    // Active user count
    User.countDocuments({ isActive: true }),

    // Unique customers in period (for retention estimate)
    Transaction.aggregate([
      { $match: { ...match, status: 'completed' } },
      {
        $group: {
          _id: '$customer.email',
        },
      },
      { $count: 'uniqueCustomers' },
    ]),
  ]);

  const revenue = revenueStats[0] || { totalRevenue: 0, totalOrders: 0, avgOrderValue: 0 };
  const mrr = subscriptionRevenue[0]?.mrr || 0;
  const customerCount = uniqueCustomers[0]?.uniqueCustomers || 0;

  // Retention rate estimate: repeat customers / total unique customers
  // (customers who transacted > 1 time in the period)
  const [repeatCustomers] = await Transaction.aggregate([
    { $match: { ...match, status: 'completed' } },
    { $group: { _id: '$customer.email', txCount: { $sum: 1 } } },
    { $match: { txCount: { $gt: 1 } } },
    { $count: 'repeatCustomers' },
  ]);

  const retentionRate = customerCount > 0
    ? Number(((repeatCustomers?.repeatCustomers || 0) / customerCount * 100).toFixed(2))
    : 0;

  const result = {
    mrr: Number(mrr.toFixed(2)),
    arpu: activeUsers > 0 ? Number((revenue.totalRevenue / activeUsers).toFixed(2)) : 0,
    avgOrderValue: Number((revenue.avgOrderValue || 0).toFixed(2)),
    retentionRate,
    totalRevenue: Number(revenue.totalRevenue.toFixed(2)),
    totalOrders: revenue.totalOrders,
  };

  cacheService.set(key, result, CACHE_TTL);
  return result;
};

/**
 * Heatmap Data
 *
 * Aggregates activity counts by day-of-week (1=Sun..7=Sat) and hour (0..23).
 * Used to render a GitHub-style contribution/activity heatmap.
 *
 * Returns an array of { dayOfWeek, hour, count } objects.
 */
export const getHeatmapData = async () => {
  const key = cacheKey('heatmap', {});
  const cached = cacheService.get(key);
  if (cached) return cached;

  const result = await Activity.aggregate([
    {
      $group: {
        _id: {
          dayOfWeek: { $dayOfWeek: '$timestamp' }, // 1=Sunday, 7=Saturday
          hour: { $hour: '$timestamp' },
        },
        count: { $sum: 1 },
      },
    },
    {
      $project: {
        _id: 0,
        dayOfWeek: '$_id.dayOfWeek',
        hour: '$_id.hour',
        count: 1,
      },
    },
    { $sort: { dayOfWeek: 1, hour: 1 } },
  ]);

  cacheService.set(key, result, CACHE_TTL);
  return result;
};
