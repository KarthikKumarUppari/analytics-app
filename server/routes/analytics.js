import { Router } from 'express';
import {
  getDashboard,
  getRevenue,
  getCategories,
  getProducts,
  getRegions,
  getUserGrowth,
  getTransactions,
  getKPIs,
  getHeatmap,
} from '../controllers/analyticsController.js';
import authenticate from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { analyticsQuerySchema } from '../utils/validators.js';

/**
 * Analytics Routes
 *
 * All routes require authentication.
 * Query params are validated against analyticsQuerySchema.
 *
 * GET /api/analytics/dashboard    - Full dashboard payload
 * GET /api/analytics/revenue      - Revenue over time
 * GET /api/analytics/categories   - Sales by category
 * GET /api/analytics/products     - Top products
 * GET /api/analytics/regions      - Regional performance
 * GET /api/analytics/users        - User growth
 * GET /api/analytics/transactions - Recent transactions (paginated)
 * GET /api/analytics/kpis         - Key performance indicators
 * GET /api/analytics/heatmap      - Activity heatmap data
 */
const router = Router();

// All analytics routes require authentication
router.use(authenticate);

router.get('/dashboard', validate(analyticsQuerySchema), getDashboard);
router.get('/revenue', validate(analyticsQuerySchema), getRevenue);
router.get('/categories', validate(analyticsQuerySchema), getCategories);
router.get('/products', validate(analyticsQuerySchema), getProducts);
router.get('/regions', validate(analyticsQuerySchema), getRegions);
router.get('/users', getUserGrowth);
router.get('/transactions', getTransactions);
router.get('/kpis', validate(analyticsQuerySchema), getKPIs);
router.get('/heatmap', getHeatmap);

export default router;
