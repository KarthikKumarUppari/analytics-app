import * as analyticsService from '../services/analyticsService.js';
import { generateInsights } from '../services/insightsService.js';
import logger from '../utils/logger.js';

/**
 * Analytics Controller
 *
 * Thin controller layer — each handler parses query params,
 * delegates to analyticsService, and returns the result.
 *
 * All endpoints expect validated query params (via validate middleware):
 *   ?period=30d&region=North America&category=Electronics
 */

/**
 * GET /api/analytics/dashboard
 *
 * Returns the full dashboard payload: stats, categories, regions,
 * KPIs, and generated insights. This is the "one call for everything"
 * endpoint that the dashboard frontend uses on initial load.
 */
export const getDashboard = async (req, res, next) => {
  try {
    const filters = req.query;

    // Fetch all dashboard data in parallel
    const [stats, categories, regions, kpis] = await Promise.all([
      analyticsService.getDashboardStats(filters),
      analyticsService.getSalesByCategory(filters),
      analyticsService.getRegionalPerformance(filters),
      analyticsService.getKPIs(filters),
    ]);

    // Generate business insights from the aggregated data
    const insights = generateInsights({ stats, categories, regions, kpis });

    res.json({
      success: true,
      data: {
        stats,
        categories,
        regions,
        kpis,
        insights,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/analytics/revenue
 *
 * Revenue over time — time-series data for line/area charts.
 */
export const getRevenue = async (req, res, next) => {
  try {
    const { period = '30d', ...filters } = req.query;
    const data = await analyticsService.getRevenueOverTime(period, filters);

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/analytics/categories
 *
 * Sales breakdown by product category — data for pie/donut charts.
 */
export const getCategories = async (req, res, next) => {
  try {
    const data = await analyticsService.getSalesByCategory(req.query);

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/analytics/products
 *
 * Top products ranked by total revenue.
 */
export const getProducts = async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const data = await analyticsService.getTopProducts(limit, req.query);

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/analytics/regions
 *
 * Revenue and order metrics by geographic region.
 */
export const getRegions = async (req, res, next) => {
  try {
    const data = await analyticsService.getRegionalPerformance(req.query);

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/analytics/users
 *
 * User registration growth over time.
 */
export const getUserGrowth = async (req, res, next) => {
  try {
    const { period = '30d' } = req.query;
    const data = await analyticsService.getUserGrowth(period);

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/analytics/transactions
 *
 * Paginated list of recent transactions.
 */
export const getTransactions = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const data = await analyticsService.getRecentTransactions(page, limit);

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/analytics/kpis
 *
 * Key Performance Indicators: MRR, ARPU, AOV, retention rate.
 */
export const getKPIs = async (req, res, next) => {
  try {
    const data = await analyticsService.getKPIs(req.query);

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/analytics/heatmap
 *
 * Activity heatmap data: count by dayOfWeek × hour.
 */
export const getHeatmap = async (req, res, next) => {
  try {
    const data = await analyticsService.getHeatmapData();

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};
