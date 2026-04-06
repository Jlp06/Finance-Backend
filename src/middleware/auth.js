/**
 * Authentication & Authorization Middleware
 * Handles JWT verification and role-based access control
 */

const jwt = require('jsonwebtoken');
const { getDb } = require('../config/database');
require('dotenv').config();

/**
 * Verify JWT token and attach user info to request
 */
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // "Bearer TOKEN"

  if (!token) {
    return res.status(401).json({
      status: 'error',
      message: 'Access denied. No token provided.',
      code: 'NO_TOKEN'
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // { id, username, role }
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        status: 'error',
        message: 'Token expired',
        code: 'TOKEN_EXPIRED'
      });
    }
    return res.status(403).json({
      status: 'error',
      message: 'Invalid token',
      code: 'INVALID_TOKEN'
    });
  }
};

/**
 * Role-based access control middleware
 * @param {string|string[]} allowedRoles - Role(s) that are allowed
 * @returns {Function} Middleware function
 */
const authorize = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        status: 'error',
        message: 'Authentication required',
        code: 'NOT_AUTHENTICATED'
      });
    }

    const rolesArray = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];

    if (!rolesArray.includes(req.user.role)) {
      return res.status(403).json({
        status: 'error',
        message: `Access denied. Required role(s): ${rolesArray.join(', ')}`,
        code: 'INSUFFICIENT_PERMISSIONS',
        requiredRoles: rolesArray,
        userRole: req.user.role
      });
    }

    next();
  };
};

/**
 * Check if user owns a resource or is admin
 * Used for row-level access control
 */
const checkResourceAccess = async (req, res, next) => {
  const { recordId } = req.params;
  const db = getDb();

  try {
    const record = await db.get(
      'SELECT user_id FROM financial_records WHERE id = ? AND is_deleted = 0',
      [recordId]
    );

    if (!record) {
      return res.status(404).json({
        status: 'error',
        message: 'Record not found',
        code: 'RECORD_NOT_FOUND'
      });
    }

    // Admin can access anything, others can only access their own
    if (req.user.role === 'admin' || record.user_id === req.user.id) {
      req.resource = record;
      next();
    } else {
      return res.status(403).json({
        status: 'error',
        message: 'You do not have permission to access this record',
        code: 'INSUFFICIENT_PERMISSIONS'
      });
    }
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Internal server error',
      code: 'SERVER_ERROR'
    });
  }
};

module.exports = {
  authenticateToken,
  authorize,
  checkResourceAccess
};
