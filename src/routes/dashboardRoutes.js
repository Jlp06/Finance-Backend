/**
 * Analytics & Dashboard Routes
 * GET /dashboard/summary - Dashboard summary
 * GET /dashboard/categories - Category breakdown
 * GET /dashboard/trends - Monthly/weekly trends
 * GET /dashboard/activity - Recent activity
 * GET /dashboard/comprehensive - Complete dashboard data
 */

const express = require('express');
const { authenticateToken, authorize } = require('../middleware/auth');
const analyticsService = require('../services/analyticsService');

const router = express.Router();

/**
 * GET /dashboard/summary
 * Get dashboard summary: total income, expenses, net balance
 * Accessible to: analyst, admin
 */
router.get('/summary', authenticateToken, authorize(['analyst', 'admin']), async (req, res) => {
  try {
    const summary = await analyticsService.getDashboardSummary(req.user.id);

    res.status(200).json({
      status: 'success',
      data: summary
    });
  } catch (error) {
    const statusCode = error.status || 500;
    res.status(statusCode).json({
      status: 'error',
      message: error.message || 'Internal server error',
      code: error.code || 'SERVER_ERROR'
    });
  }
});

/**
 * GET /dashboard/categories
 * Get category-wise breakdown
 * Query params: ?type=income (optional, filter by income or expense)
 */
router.get('/categories', authenticateToken, authorize(['analyst', 'admin']), async (req, res) => {
  try {
    const { type } = req.query;

    const breakdown = await analyticsService.getCategoryBreakdown(req.user.id, type);

    res.status(200).json({
      status: 'success',
      data: breakdown
    });
  } catch (error) {
    const statusCode = error.status || 500;
    res.status(statusCode).json({
      status: 'error',
      message: error.message || 'Internal server error',
      code: error.code || 'SERVER_ERROR'
    });
  }
});

/**
 * GET /dashboard/trends
 * Get trends data (monthly or weekly)
 * Query params: ?period=monthly (or weekly)
 */
router.get('/trends', authenticateToken, authorize(['analyst', 'admin']), async (req, res) => {
  try {
    const { period = 'monthly' } = req.query;

    const trends = await analyticsService.getTrends(req.user.id, period);

    res.status(200).json({
      status: 'success',
      data: trends
    });
  } catch (error) {
    const statusCode = error.status || 500;
    res.status(statusCode).json({
      status: 'error',
      message: error.message || 'Internal server error',
      code: error.code || 'SERVER_ERROR'
    });
  }
});

/**
 * GET /dashboard/activity
 * Get recent activity
 * Query params: ?limit=10 (default 10, max 50)
 */
router.get('/activity', authenticateToken, authorize(['analyst', 'admin']), async (req, res) => {
  try {
    let { limit = 10 } = req.query;
    limit = Math.min(parseInt(limit), 50); // Max 50

    const activity = await analyticsService.getRecentActivity(req.user.id, limit);

    res.status(200).json({
      status: 'success',
      data: activity
    });
  } catch (error) {
    const statusCode = error.status || 500;
    res.status(statusCode).json({
      status: 'error',
      message: error.message || 'Internal server error',
      code: error.code || 'SERVER_ERROR'
    });
  }
});

/**
 * GET /dashboard/comprehensive
 * Get complete dashboard data in one call
 * Includes: summary, categories, trends, recent activity
 */
router.get('/comprehensive', authenticateToken, authorize(['analyst', 'admin']), async (req, res) => {
  try {
    const dashboard = await analyticsService.getComprehensiveDashboard(req.user.id);

    res.status(200).json({
      status: 'success',
      data: dashboard
    });
  } catch (error) {
    const statusCode = error.status || 500;
    res.status(statusCode).json({
      status: 'error',
      message: error.message || 'Internal server error',
      code: error.code || 'SERVER_ERROR'
    });
  }
});

module.exports = router;
