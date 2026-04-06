/**
 * Financial Records Service
 * Handles financial record operations: create, read, update, delete, filter
 */

const { getDb } = require('../config/database');

/**
 * Create a new financial record
 */
async function createRecord(userId, recordData) {
  const { amount, type, category, date, notes } = recordData;

  // Validation
  if (!amount || !type || !category || !date) {
    throw {
      status: 400,
      message: 'Amount, type, category, and date are required',
      code: 'VALIDATION_ERROR'
    };
  }

  if (!['income', 'expense'].includes(type)) {
    throw {
      status: 400,
      message: 'Type must be either "income" or "expense"',
      code: 'VALIDATION_ERROR'
    };
  }

  if (isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
    throw {
      status: 400,
      message: 'Amount must be a positive number',
      code: 'VALIDATION_ERROR'
    };
  }

  // Validate date format (YYYY-MM-DD)
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(date)) {
    throw {
      status: 400,
      message: 'Date must be in YYYY-MM-DD format',
      code: 'VALIDATION_ERROR'
    };
  }

  try {
    const db = getDb();
    const result = await db.run(
      `INSERT INTO financial_records (user_id, amount, type, category, date, notes)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, parseFloat(amount), type, category, date, notes || null]
    );

    return getRecordById(result.lastID, userId);
  } catch (error) {
    throw {
      status: 500,
      message: 'Failed to create record',
      code: 'SERVER_ERROR'
    };
  }
}

/**
 * Get record by ID
 */
async function getRecordById(recordId, userId = null) {
  try {
    const db = getDb();
    
    let query = 'SELECT * FROM financial_records WHERE id = ? AND is_deleted = 0';
    const params = [recordId];

    // If userId provided, check access
    if (userId) {
      query += ' AND user_id = ?';
      params.push(userId);
    }

    const record = await db.get(query, params);

    if (!record) {
      throw {
        status: 404,
        message: 'Record not found',
        code: 'RECORD_NOT_FOUND'
      };
    }

    return record;
  } catch (error) {
    if (error.status) throw error;
    throw {
      status: 500,
      message: 'Failed to fetch record',
      code: 'SERVER_ERROR'
    };
  }
}

/**
 * Get all records for a user with filtering and pagination
 */
async function getRecords(userId, filters = {}) {
  const {
    type,
    category,
    startDate,
    endDate,
    minAmount,
    maxAmount,
    limit = 50,
    offset = 0
  } = filters;

  try {
    const db = getDb();
    let query = 'SELECT * FROM financial_records WHERE user_id = ? AND is_deleted = 0';
    const params = [userId];

    // Apply filters
    if (type) {
      query += ' AND type = ?';
      params.push(type);
    }

    if (category) {
      query += ' AND category = ?';
      params.push(category);
    }

    if (startDate) {
      query += ' AND date >= ?';
      params.push(startDate);
    }

    if (endDate) {
      query += ' AND date <= ?';
      params.push(endDate);
    }

    if (minAmount !== undefined && minAmount !== null) {
      query += ' AND amount >= ?';
      params.push(parseFloat(minAmount));
    }

    if (maxAmount !== undefined && maxAmount !== null) {
      query += ' AND amount <= ?';
      params.push(parseFloat(maxAmount));
    }

    // Count total matching records
    const countResult = await db.get(
      `SELECT COUNT(*) as count FROM financial_records 
       WHERE user_id = ? AND is_deleted = 0`,
      [userId]
    );

    // Get paginated records
    const records = await db.all(
      `${query} ORDER BY date DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    return {
      data: records,
      pagination: {
        total: countResult.count,
        limit,
        offset,
        hasMore: offset + limit < countResult.count
      }
    };
  } catch (error) {
    throw {
      status: 500,
      message: 'Failed to fetch records',
      code: 'SERVER_ERROR'
    };
  }
}

/**
 * Update a record
 */
async function updateRecord(recordId, userId, updateData) {
  const { amount, type, category, date, notes } = updateData;

  // Validate provided fields
  if (amount !== undefined && (isNaN(parseFloat(amount)) || parseFloat(amount) <= 0)) {
    throw {
      status: 400,
      message: 'Amount must be a positive number',
      code: 'VALIDATION_ERROR'
    };
  }

  if (type !== undefined && !['income', 'expense'].includes(type)) {
    throw {
      status: 400,
      message: 'Type must be either "income" or "expense"',
      code: 'VALIDATION_ERROR'
    };
  }

  if (date !== undefined) {
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(date)) {
      throw {
        status: 400,
        message: 'Date must be in YYYY-MM-DD format',
        code: 'VALIDATION_ERROR'
      };
    }
  }

  try {
    const db = getDb();

    // Check if record exists and user owns it
    const record = await getRecordById(recordId, userId);

    // Build dynamic update query
    const updates = [];
    const params = [];

    if (amount !== undefined) {
      updates.push('amount = ?');
      params.push(parseFloat(amount));
    }
    if (type !== undefined) {
      updates.push('type = ?');
      params.push(type);
    }
    if (category !== undefined) {
      updates.push('category = ?');
      params.push(category);
    }
    if (date !== undefined) {
      updates.push('date = ?');
      params.push(date);
    }
    if (notes !== undefined) {
      updates.push('notes = ?');
      params.push(notes);
    }

    if (updates.length === 0) {
      throw {
        status: 400,
        message: 'No fields to update',
        code: 'VALIDATION_ERROR'
      };
    }

    updates.push('updated_at = CURRENT_TIMESTAMP');
    params.push(recordId);
    params.push(userId);

    await db.run(
      `UPDATE financial_records SET ${updates.join(', ')} 
       WHERE id = ? AND user_id = ?`,
      params
    );

    return getRecordById(recordId, userId);
  } catch (error) {
    if (error.status) throw error;
    throw {
      status: 500,
      message: 'Failed to update record',
      code: 'SERVER_ERROR'
    };
  }
}

/**
 * Soft delete a record
 */
async function deleteRecord(recordId, userId) {
  try {
    const db = getDb();

    // Check if record exists and user owns it
    await getRecordById(recordId, userId);

    await db.run(
      'UPDATE financial_records SET is_deleted = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?',
      [recordId, userId]
    );

    return { success: true, message: 'Record deleted successfully' };
  } catch (error) {
    if (error.status) throw error;
    throw {
      status: 500,
      message: 'Failed to delete record',
      code: 'SERVER_ERROR'
    };
  }
}

module.exports = {
  createRecord,
  getRecordById,
  getRecords,
  updateRecord,
  deleteRecord
};
