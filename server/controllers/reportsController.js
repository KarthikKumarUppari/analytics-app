import * as analyticsService from '../services/analyticsService.js';
import { generatePDF, generateCSV } from '../services/reportService.js';
import { formatCurrency } from '../utils/helpers.js';
import logger from '../utils/logger.js';

/**
 * Reports Controller
 *
 * Generates downloadable analytics reports in PDF or CSV format.
 * The controller assembles the report data from the analytics service,
 * then delegates to the report service for formatting.
 */

/**
 * POST /api/reports/generate
 *
 * Generates a report based on the requested type (pdf or csv).
 * Fetches live analytics data and formats it into the requested output.
 *
 * Body: { type: 'pdf'|'csv', title: string, period: string, sections: string[] }
 */
export const generateReport = async (req, res, next) => {
  try {
    const { type, title, period, sections } = req.body;
    const filters = { period };

    // Fetch analytics data for requested sections in parallel
    const dataPromises = {};
    if (sections.includes('revenue')) {
      dataPromises.revenue = analyticsService.getRevenueOverTime(period, filters);
    }
    if (sections.includes('categories')) {
      dataPromises.categories = analyticsService.getSalesByCategory(filters);
    }
    if (sections.includes('products')) {
      dataPromises.products = analyticsService.getTopProducts(10, filters);
    }
    if (sections.includes('regions')) {
      dataPromises.regions = analyticsService.getRegionalPerformance(filters);
    }
    if (sections.includes('kpis')) {
      dataPromises.kpis = analyticsService.getKPIs(filters);
    }

    // Await all requested data
    const keys = Object.keys(dataPromises);
    const values = await Promise.all(Object.values(dataPromises));
    const analyticsData = {};
    keys.forEach((key, i) => {
      analyticsData[key] = values[i];
    });

    if (type === 'pdf') {
      // Build the structured data object for the PDF
      const pdfData = {
        summary: [],
        table: { headers: [], rows: [] },
      };

      // KPIs summary section
      if (analyticsData.kpis) {
        const kpis = analyticsData.kpis;
        pdfData.summary = [
          { label: 'Total Revenue', value: formatCurrency(kpis.totalRevenue) },
          { label: 'Total Orders', value: kpis.totalOrders.toLocaleString() },
          { label: 'Average Order Value', value: formatCurrency(kpis.avgOrderValue) },
          { label: 'MRR', value: formatCurrency(kpis.mrr) },
          { label: 'ARPU', value: formatCurrency(kpis.arpu) },
          { label: 'Retention Rate', value: `${kpis.retentionRate}%` },
        ];
      }

      // Use the most relevant data section for the table
      if (analyticsData.products) {
        pdfData.table.headers = ['Product', 'Category', 'Revenue', 'Sales', 'Avg Price'];
        pdfData.table.rows = analyticsData.products.map((p) => [
          p.name,
          p.category,
          formatCurrency(p.totalRevenue),
          p.totalSales.toString(),
          formatCurrency(p.avgPrice),
        ]);
      } else if (analyticsData.categories) {
        pdfData.table.headers = ['Category', 'Revenue', 'Orders', 'Avg Amount', '% of Total'];
        pdfData.table.rows = analyticsData.categories.map((c) => [
          c.category,
          formatCurrency(c.totalAmount),
          c.count.toString(),
          formatCurrency(c.avgAmount),
          `${c.percentage}%`,
        ]);
      }

      const pdfStream = generatePDF(pdfData, title);

      // Set headers for PDF download
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${title.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}.pdf"`
      );

      pdfStream.pipe(res);
      logger.info(`PDF report generated: "${title}" by user ${req.user.id}`);
    } else if (type === 'csv') {
      // Build flat data for CSV export
      let csvData = [];

      if (analyticsData.products) {
        csvData = analyticsData.products.map((p) => ({
          Product: p.name,
          Category: p.category,
          Revenue: p.totalRevenue,
          Sales: p.totalSales,
          'Avg Price': p.avgPrice,
        }));
      } else if (analyticsData.categories) {
        csvData = analyticsData.categories.map((c) => ({
          Category: c.category,
          Revenue: c.totalAmount,
          Orders: c.count,
          'Avg Amount': c.avgAmount,
          'Percentage': c.percentage,
        }));
      } else if (analyticsData.regions) {
        csvData = analyticsData.regions.map((r) => ({
          Region: r.region,
          Revenue: r.revenue,
          Orders: r.orders,
          'Avg Order Value': r.avgOrderValue,
          Percentage: r.percentage,
        }));
      }

      const csvContent = generateCSV(csvData);

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${title.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}.csv"`
      );

      res.send(csvContent);
      logger.info(`CSV report generated: "${title}" by user ${req.user.id}`);
    }
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/reports/history
 *
 * Stub endpoint for report generation history.
 * In a production system, this would query a reports collection
 * that tracks who generated what and when.
 */
export const getReportHistory = async (req, res, next) => {
  try {
    // Stub: would normally query a Reports collection
    res.json({
      success: true,
      data: {
        reports: [],
        message: 'Report history tracking is not yet implemented.',
      },
    });
  } catch (error) {
    next(error);
  }
};
