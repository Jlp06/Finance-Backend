/**
 * Analytics Service
 * Provides dashboard summary data, trends, and aggregated metrics
 */

const { getDb } = require('../config/database');

/**
 * Get dashboard summary for a user
 * Returns: total income, total expenses, net balance
 */
async function getDashboardSummary(userId) {
  try {
    const db = getDb();

    const summary = await db.get(
      `SELECT 
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as total_income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as total_expenses,
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE -amount END), 0) as net_balance,
        COUNT(*) as total_records,
        COALESCE(COUNT(DISTINCT CASE WHEN type = 'income' THEN id END), 0) as income_count,
        COALESCE(COUNT(DISTINCT CASE WHEN type = 'expense' THEN id END), 0) as expense_count
       FROM financial_records 
       WHERE user_id = ? AND is_deleted = 0`,
      [userId]
    );

    return {
      totalIncome: parseFloat(summary.total_income),
      totalExpenses: parseFloat(summary.total_expenses),
      netBalance: parseFloat(summary.net_balance),
      totalRecords: summary.total_records,
      incomeCount: summary.income_count,
      expenseCount: summary.expense_count
    };
  } catch (error) {
    throw {
      status: 500,
      message: 'Failed to fetch dashboard summary',
      code: 'SERVER_ERROR'
    };
  }
}

/**
 * Get category-wise breakdown
 */
async function getCategoryBreakdown(userId, type = null) {
  try {
    const db = getDb();

    let query = `
      SELECT 
        category,
        COUNT(*) as count,
        SUM(amount) as total,
        AVG(amount) as average,
        MIN(amount) as min,
        MAX(amount) as max
       FROM financial_records 
       WHERE user_id = ? AND is_deleted = 0
    `;
    const params = [userId];

    if (type) {
      query += ' AND type = ?';
      params.push(type);
    }

    query += ' GROUP BY category ORDER BY total DESC';

    const breakdown = await db.all(query, params);

    return breakdown.map(item => ({
      category: item.category,
      count: item.count,
      total: parseFloat(item.total),
      average: parseFloat(item.average),
      min: parseFloat(item.min),
      max: parseFloat(item.max)
    }));
  } catch (error) {
    throw {
      status: 500,
      message: 'Failed to fetch category breakdown',
      code: 'SERVER_ERROR'
    };
  }
}

/**
 * Get monthly/weekly trends
 */
async function getTrends(userId, period = 'monthly') {
  try {
    const db = getDb();

    let dateFormat;
    if (period === 'weekly') {
      dateFormat = "strftime('%Y-W%W', date)";
    } else if (period === 'monthly') {
      dateFormat = "strftime('%Y-%m', date)";
    } else {
      throw {
        status: 400,
        message: 'Invalid period. Use "monthly" or "weekly"',
        code: 'VALIDATION_ERROR'
      };
    }

    const trends = await db.all(
      `SELECT 
        ${dateFormat} as period,
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as expenses,
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE -amount END), 0) as net,
        COUNT(*) as transaction_count
       FROM financial_records 
       WHERE user_id = ? AND is_deleted = 0
       GROUP BY period
       ORDER BY period DESC
       LIMIT 12`,
      [userId]
    );

    return trends.map(item => ({
      period: item.period,
      income: parseFloat(item.income),
      expenses: parseFloat(item.expenses),
      net: parseFloat(item.net),
      transactionCount: item.transaction_count
    }));
  } catch (error) {
    if (error.status) throw error;
    throw {
      status: 500,
      message: 'Failed to fetch trends',
      code: 'SERVER_ERROR'
    };
  }
}

/**
 * Get recent activity
 */
async function getRecentActivity(userId, limit = 10) {
  try {
    const db = getDb();

    const records = await db.all(
      `SELECT * FROM financial_records 
       WHERE user_id = ? AND is_deleted = 0
       ORDER BY date DESC, created_at DESC
       LIMIT ?`,
      [userId, limit]
    );

    return records.map(record => ({
      id: record.id,
      amount: parseFloat(record.amount),
      type: record.type,
      category: record.category,
      date: record.date,
      notes: record.notes,
      createdAt: record.created_at,
      updatedAt: record.updated_at
    }));
  } catch (error) {
    throw {
      status: 500,
      message: 'Failed to fetch recent activity',
      code: 'SERVER_ERROR'
    };
  }
}

/**
 * Get comprehensive dashboard data
 * Combines summary, category breakdown, trends, and recent activity
 */
async function getComprehensiveDashboard(userId) {
  try {
    const [summary, incomeByCategory, expenseByCategory, monthlyTrends, recentActivity] = await Promise.all([
      getDashboardSummary(userId),
      getCategoryBreakdown(userId, 'income'),
      getCategoryBreakdown(userId, 'expense'),
      getTrends(userId, 'monthly'),
      getRecentActivity(userId, 10)
    ]);

    return {
      summary,
      categoryBreakdown: {
        income: incomeByCategory,
        expenses: expenseByCategory
      },
      trends: {
        monthly: monthlyTrends
      },
      recentActivity
    };
  } catch (error) {
    if (error.status) throw error;
    throw {
      status: 500,
      message: 'Failed to fetch dashboard data',
      code: 'SERVER_ERROR'
    };
  }
}

module.exports = {
  getDashboardSummary,
  getCategoryBreakdown,
  getTrends,
  getRecentActivity,
  getComprehensiveDashboard
};
