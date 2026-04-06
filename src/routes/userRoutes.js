/**
 * User Management Routes
 * GET /users - Get all users (admin only)
 * GET /users/:userId - Get user details
 * PUT /users/:userId - Update user (admin or self)
 */

const express = require('express');
const { authenticateToken, authorize } = require('../middleware/auth');
const userService = require('../services/userService');

const router = express.Router();

/**
 * GET /users
 * Get all users (admin only)
 * Query params: ?limit=50&offset=0
 */
router.get('/', authenticateToken, authorize('admin'), async (req, res) => {
  try {
    const { limit = 50, offset = 0 } = req.query;

    const result = await userService.getAllUsers(
      parseInt(limit),
      parseInt(offset)
    );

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
 * GET /users/:userId
 * Get user details
 * Can be accessed by self or admin
 */
router.get('/:userId', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;

    // Users can only view their own profile unless they're admin
    if (req.user.role !== 'admin' && req.user.id !== parseInt(userId)) {
      return res.status(403).json({
        status: 'error',
        message: 'You do not have permission to view this user',
        code: 'INSUFFICIENT_PERMISSIONS'
      });
    }

    const user = await userService.getUserById(userId);

    res.status(200).json({
      status: 'success',
      data: user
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
 * PUT /users/:userId
 * Update user information
 * Admin can update any user, users can update themselves
 * 
 * Body: {
 *   "role": "analyst",
 *   "status": "inactive",
 *   "email": "newemail@example.com"
 * }
 */
router.put('/:userId', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    const updateData = req.body;

    // Users can only update their own profile unless they're admin
    if (req.user.role !== 'admin' && req.user.id !== parseInt(userId)) {
      return res.status(403).json({
        status: 'error',
        message: 'You do not have permission to update this user',
        code: 'INSUFFICIENT_PERMISSIONS'
      });
    }

    // Non-admins cannot change their own role
    if (req.user.role !== 'admin' && updateData.role) {
      return res.status(403).json({
        status: 'error',
        message: 'You do not have permission to change user roles',
        code: 'INSUFFICIENT_PERMISSIONS'
      });
    }

    const updatedUser = await userService.updateUser(userId, updateData);

    res.status(200).json({
      status: 'success',
      message: 'User updated successfully',
      data: updatedUser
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
