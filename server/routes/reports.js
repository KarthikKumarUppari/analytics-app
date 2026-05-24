import { Router } from 'express';
import { generateReport, getReportHistory } from '../controllers/reportsController.js';
import authenticate from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { generateReportSchema } from '../utils/validators.js';

/**
 * Report Routes
 *
 * POST /api/reports/generate - Generate and download a report (PDF/CSV)
 * GET  /api/reports/history  - Get report generation history (stub)
 */
const router = Router();

// All report routes require authentication
router.use(authenticate);

router.post('/generate', validate(generateReportSchema), generateReport);
router.get('/history', getReportHistory);

export default router;
