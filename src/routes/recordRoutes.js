/**
 * Financial Records Routes
 * GET /records - Get user's records
 * POST /records - Create new record
 * GET /records/:recordId - Get record details
 * PUT /records/:recordId - Update record
 * DELETE /records/:recordId - Delete record
 */

const express = require('express');
const { authenticateToken, authorize, checkResourceAccess } = require('../middleware/auth');
const recordService = require('../services/recordService');

const router = express.Router();

/**
 * GET /records
 * Get financial records for authenticated user
 * Query params: ?type=income&category=salary&startDate=2024-01-01&endDate=2024-12-31&limit=50&offset=0
 * 
 * Filters:
 * - type: 'income' or 'expense'
 * - category: category name
 * - startDate: YYYY-MM-DD
 * - endDate: YYYY-MM-DD
 * - minAmount: minimum amount
 * - maxAmount: maximum amount
 * - limit: records per page (default 50)
 * - offset: pagination offset (default 0)
 */
router.get('/', authenticateToken, authorize(['analyst', 'admin']), async (req, res) => {
  try {
    const {
      type,
      category,
      startDate,
      endDate,
      minAmount,
      maxAmount,
      limit = 50,
      offset = 0
    } = req.query;

    // Build filters
    const filters = {
      limit: parseInt(limit),
      offset: parseInt(offset)
    };

    if (type) filters.type = type;
    if (category) filters.category = category;
    if (startDate) filters.startDate = startDate;
    if (endDate) filters.endDate = endDate;
    if (minAmount !== undefined) filters.minAmount = minAmount;
    if (maxAmount !== undefined) filters.maxAmount = maxAmount;

    const result = await recordService.getRecords(req.user.id, filters);

    res.status(200).json({
      status: 'success',
      data: result.data,
      pagination: result.pagination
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
 * POST /records
 * Create a new financial record
 * Only analysts and admins can create records
 * 
 * Body: {
 *   "amount": 1500.00,
 *   "type": "expense",
 *   "category": "utilities",
 *   "date": "2024-02-05",
 *   "notes": "Monthly bills"
 * }
 */
router.post('/', authenticateToken, authorize(['analyst', 'admin']), async (req, res) => {
  try {
    const recordData = req.body;

    const newRecord = await recordService.createRecord(req.user.id, recordData);

    res.status(201).json({
      status: 'success',
      message: 'Record created successfully',
      data: newRecord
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
 * GET /records/:recordId
 * Get specific record details
 * Users can only view their own records, admins can view any
 */
router.get('/:recordId', authenticateToken, authorize(['analyst', 'admin']), async (req, res) => {
  try {
    const { recordId } = req.params;

    // Get record with user ownership check
    const record = await recordService.getRecordById(
      recordId,
      req.user.role === 'admin' ? null : req.user.id
    );

    // Additional check for admin to view any record
    if (req.user.role !== 'admin' && record.user_id !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'You do not have permission to view this record',
        code: 'INSUFFICIENT_PERMISSIONS'
      });
    }

    res.status(200).json({
      status: 'success',
      data: record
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
 * PUT /records/:recordId
 * Update a financial record
 * Only admins or record owner can update
 * 
 * Body: {
 *   "amount": 2000.00,
 *   "category": "groceries",
 *   "notes": "Updated notes"
 * }
 */
router.put('/:recordId', authenticateToken, authorize(['analyst', 'admin']), async (req, res) => {
  try {
    const { recordId } = req.params;
    const updateData = req.body;

    // For non-admins, check record ownership
    if (req.user.role !== 'admin') {
      const record = await recordService.getRecordById(recordId, req.user.id);
      if (record.user_id !== req.user.id) {
        return res.status(403).json({
          status: 'error',
          message: 'You do not have permission to update this record',
          code: 'INSUFFICIENT_PERMISSIONS'
        });
      }
    }

    const updatedRecord = await recordService.updateRecord(
      recordId,
      req.user.role === 'admin' ? null : req.user.id,
      updateData
    );

    res.status(200).json({
      status: 'success',
      message: 'Record updated successfully',
      data: updatedRecord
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
 * DELETE /records/:recordId
 * Delete a financial record (soft delete)
 * Only admins or record owner can delete
 */
router.delete('/:recordId', authenticateToken, authorize(['analyst', 'admin']), async (req, res) => {
  try {
    const { recordId } = req.params;

    // For non-admins, check record ownership
    if (req.user.role !== 'admin') {
      const record = await recordService.getRecordById(recordId, req.user.id);
      if (record.user_id !== req.user.id) {
        return res.status(403).json({
          status: 'error',
          message: 'You do not have permission to delete this record',
          code: 'INSUFFICIENT_PERMISSIONS'
        });
      }
    }

    const result = await recordService.deleteRecord(
      recordId,
      req.user.role === 'admin' ? null : req.user.id
    );

    res.status(200).json({
      status: 'success',
      message: 'Record deleted successfully',
      data: result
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
