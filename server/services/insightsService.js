import { formatCurrency, calculatePercentageChange } from '../utils/helpers.js';
import logger from '../utils/logger.js';

/**
 * Insights Service — "AI" Insights Engine
 *
 * Analyzes dashboard statistics and generates human-readable insights.
 * This isn't machine learning — it's rule-based analysis that looks at
 * percentage changes, thresholds, and trends to produce actionable
 * business intelligence.
 *
 * Insight types:
 *  - trend:          Directional movement in a metric (up/down)
 *  - anomaly:        Unusual value that deviates from expectations
 *  - recommendation: Actionable suggestion based on data patterns
 *  - prediction:     Simple linear extrapolation of current trends
 *
 * Severities:
 *  - success:  Positive trend (green)
 *  - info:     Neutral observation (blue)
 *  - warning:  Needs attention (yellow)
 *  - critical: Requires immediate action (red)
 */

/**
 * Generate insights from dashboard analytics data.
 *
 * @param {Object} analyticsData - Object containing:
 *   - stats: dashboard stats (revenue, orders, growth percentages)
 *   - categories: sales by category breakdown
 *   - regions: regional performance data
 *   - kpis: KPI metrics
 * @returns {Array<Object>} Array of insight objects
 */
export const generateInsights = (analyticsData) => {
  const insights = [];

  try {
    const { stats, categories, regions, kpis } = analyticsData;

    // ─── Revenue Trend ──────────────────────────────────────
    if (stats) {
      if (stats.revenueGrowth > 0) {
        insights.push({
          type: 'trend',
          message: `Revenue increased ${stats.revenueGrowth}% compared to the previous period, reaching ${formatCurrency(stats.totalRevenue)}.`,
          severity: stats.revenueGrowth > 20 ? 'success' : 'info',
          metric: 'revenue',
          value: stats.revenueGrowth,
        });
      } else if (stats.revenueGrowth < 0) {
        insights.push({
          type: 'trend',
          message: `Revenue declined ${Math.abs(stats.revenueGrowth)}% compared to the previous period. Current total: ${formatCurrency(stats.totalRevenue)}.`,
          severity: stats.revenueGrowth < -15 ? 'critical' : 'warning',
          metric: 'revenue',
          value: stats.revenueGrowth,
        });
      }

      // ─── Orders Trend ──────────────────────────────────────
      if (stats.ordersGrowth > 0) {
        insights.push({
          type: 'trend',
          message: `Order volume is up ${stats.ordersGrowth}% with ${stats.totalOrders} orders this period.`,
          severity: 'success',
          metric: 'orders',
          value: stats.ordersGrowth,
        });
      } else if (stats.ordersGrowth < -10) {
        insights.push({
          type: 'anomaly',
          message: `Order volume dropped ${Math.abs(stats.ordersGrowth)}%. This may indicate a demand issue or seasonal dip.`,
          severity: 'warning',
          metric: 'orders',
          value: stats.ordersGrowth,
        });
      }

      // ─── Conversion Rate ───────────────────────────────────
      if (stats.conversionRate < 80) {
        insights.push({
          type: 'recommendation',
          message: `Conversion rate is ${stats.conversionRate}%. Consider reviewing failed/pending transactions to improve completion rates.`,
          severity: 'warning',
          metric: 'conversionRate',
          value: stats.conversionRate,
        });
      } else if (stats.conversionRate >= 90) {
        insights.push({
          type: 'trend',
          message: `Excellent conversion rate of ${stats.conversionRate}%. Transaction processing is healthy.`,
          severity: 'success',
          metric: 'conversionRate',
          value: stats.conversionRate,
        });
      }
    }

    // ─── Top Category Insight ─────────────────────────────────
    if (categories && categories.length > 0) {
      const topCategory = categories[0];
      insights.push({
        type: 'trend',
        message: `${topCategory.category} is your top-performing category at ${topCategory.percentage}% of total revenue (${formatCurrency(topCategory.totalAmount)}).`,
        severity: 'info',
        metric: 'category',
        value: topCategory.percentage,
      });

      // Low-performing category warning
      const weakCategories = categories.filter((c) => c.percentage < 5);
      if (weakCategories.length > 0) {
        insights.push({
          type: 'recommendation',
          message: `${weakCategories.map((c) => c.category).join(', ')} ${weakCategories.length === 1 ? 'accounts' : 'account'} for less than 5% of revenue each. Consider marketing pushes or product reviews.`,
          severity: 'info',
          metric: 'category',
          value: weakCategories.length,
        });
      }
    }

    // ─── Regional Insights ────────────────────────────────────
    if (regions && regions.length > 0) {
      const topRegion = regions[0];
      insights.push({
        type: 'trend',
        message: `${topRegion.region} leads with ${topRegion.percentage}% of revenue (${formatCurrency(topRegion.revenue)}) across ${topRegion.orders} orders.`,
        severity: 'info',
        metric: 'region',
        value: topRegion.percentage,
      });

      // Check for heavily concentrated revenue (> 50% in one region)
      if (topRegion.percentage > 50) {
        insights.push({
          type: 'recommendation',
          message: `Over ${topRegion.percentage}% of revenue comes from ${topRegion.region}. Consider diversifying regional presence to reduce risk.`,
          severity: 'warning',
          metric: 'regionConcentration',
          value: topRegion.percentage,
        });
      }
    }

    // ─── KPI Insights ─────────────────────────────────────────
    if (kpis) {
      // MRR projection
      if (kpis.mrr > 0) {
        const projectedAnnual = kpis.mrr * 12;
        insights.push({
          type: 'prediction',
          message: `Based on current MRR of ${formatCurrency(kpis.mrr)}, projected annual recurring revenue is ${formatCurrency(projectedAnnual)}.`,
          severity: 'info',
          metric: 'mrr',
          value: projectedAnnual,
        });
      }

      // Retention rate
      if (kpis.retentionRate > 0) {
        if (kpis.retentionRate >= 70) {
          insights.push({
            type: 'trend',
            message: `Customer retention rate is strong at ${kpis.retentionRate}%. Loyal customers are driving repeat revenue.`,
            severity: 'success',
            metric: 'retention',
            value: kpis.retentionRate,
          });
        } else if (kpis.retentionRate < 40) {
          insights.push({
            type: 'recommendation',
            message: `Customer retention rate is ${kpis.retentionRate}%. Consider implementing loyalty programs or improving post-purchase engagement.`,
            severity: 'warning',
            metric: 'retention',
            value: kpis.retentionRate,
          });
        }
      }

      // Revenue projection based on current trend
      if (stats && stats.totalRevenue > 0) {
        // Simple linear extrapolation: if current 30d pace continues for 30 more days
        const projectedMonthly = stats.totalRevenue;
        insights.push({
          type: 'prediction',
          message: `Projected monthly revenue: ${formatCurrency(projectedMonthly)} based on current period trends.`,
          severity: 'info',
          metric: 'projectedRevenue',
          value: projectedMonthly,
        });
      }
    }
  } catch (error) {
    logger.error(`Error generating insights: ${error.message}`);
    insights.push({
      type: 'anomaly',
      message: 'Unable to generate some insights due to incomplete data.',
      severity: 'warning',
      metric: 'system',
      value: 0,
    });
  }

  return insights;
};
