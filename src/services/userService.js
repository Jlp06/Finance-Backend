/**
 * User Service
 * Handles user creation, authentication, and user management logic
 */

const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { getDb } = require('../config/database');
require('dotenv').config();

/**
 * Create a new user
 * @param {Object} userData - { username, email, password, role, status }
 * @returns {Promise<Object>} Created user object
 */
async function createUser(userData) {
  const { username, email, password, role = 'viewer', status = 'active' } = userData;
  
  // Validation
  if (!username || !email || !password) {
    throw {
      status: 400,
      message: 'Username, email, and password are required',
      code: 'VALIDATION_ERROR'
    };
  }

  if (!['admin', 'analyst', 'viewer'].includes(role)) {
    throw {
      status: 400,
      message: 'Invalid role. Must be: admin, analyst, or viewer',
      code: 'VALIDATION_ERROR'
    };
  }

  if (!['active', 'inactive'].includes(status)) {
    throw {
      status: 400,
      message: 'Invalid status. Must be: active or inactive',
      code: 'VALIDATION_ERROR'
    };
  }

  // Email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    throw {
      status: 400,
      message: 'Invalid email format',
      code: 'VALIDATION_ERROR'
    };
  }

  // Password strength check
  if (password.length < 6) {
    throw {
      status: 400,
      message: 'Password must be at least 6 characters long',
      code: 'VALIDATION_ERROR'
    };
  }

  try {
    const db = getDb();
    
    // Check if user already exists
    const existingUser = await db.get(
      'SELECT id FROM users WHERE username = ? OR email = ?',
      [username, email]
    );

    if (existingUser) {
      throw {
        status: 409,
        message: 'Username or email already exists',
        code: 'DUPLICATE_USER'
      };
    }

    // Hash password
    const passwordHash = bcrypt.hashSync(password, 10);

    // Create user
    const result = await db.run(
      `INSERT INTO users (username, email, password_hash, role, status)
       VALUES (?, ?, ?, ?, ?)`,
      [username, email, passwordHash, role, status]
    );

    // Fetch and return created user
    const user = await db.get('SELECT id, username, email, role, status, created_at FROM users WHERE id = ?', [result.lastID]);
    
    return user;
  } catch (error) {
    if (error.status) throw error; // Re-throw validation errors
    throw {
      status: 500,
      message: 'Failed to create user',
      code: 'SERVER_ERROR'
    };
  }
}

/**
 * Authenticate user with username and password
 * @param {string} username
 * @param {string} password
 * @returns {Promise<Object>} { token, user }
 */
async function authenticateUser(username, password) {
  if (!username || !password) {
    throw {
      status: 400,
      message: 'Username and password are required',
      code: 'VALIDATION_ERROR'
    };
  }

  try {
    const db = getDb();
    
    const user = await db.get(
      'SELECT id, username, email, password_hash, role, status FROM users WHERE username = ?',
      [username]
    );

    if (!user) {
      throw {
        status: 401,
        message: 'Invalid username or password',
        code: 'AUTHENTICATION_FAILED'
      };
    }

    if (user.status === 'inactive') {
      throw {
        status: 403,
        message: 'User account is inactive',
        code: 'ACCOUNT_INACTIVE'
      };
    }

    // Verify password
    const isPasswordValid = bcrypt.compareSync(password, user.password_hash);
    
    if (!isPasswordValid) {
      throw {
        status: 401,
        message: 'Invalid username or password',
        code: 'AUTHENTICATION_FAILED'
      };
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        id: user.id,
        username: user.username,
        role: user.role
      },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    return {
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        status: user.status
      }
    };
  } catch (error) {
    if (error.status) throw error;
    throw {
      status: 500,
      message: 'Authentication failed',
      code: 'SERVER_ERROR'
    };
  }
}

/**
 * Get user by ID
 */
async function getUserById(userId) {
  try {
    const db = getDb();
    const user = await db.get(
      'SELECT id, username, email, role, status, created_at, updated_at FROM users WHERE id = ?',
      [userId]
    );

    if (!user) {
      throw {
        status: 404,
        message: 'User not found',
        code: 'USER_NOT_FOUND'
      };
    }

    return user;
  } catch (error) {
    if (error.status) throw error;
    throw {
      status: 500,
      message: 'Failed to fetch user',
      code: 'SERVER_ERROR'
    };
  }
}

/**
 * Get all users (admin only)
 */
async function getAllUsers(limit = 50, offset = 0) {
  try {
    const db = getDb();
    const users = await db.all(
      `SELECT id, username, email, role, status, created_at, updated_at 
       FROM users 
       ORDER BY created_at DESC
       LIMIT ? OFFSET ?`,
      [limit, offset]
    );

    const countResult = await db.get('SELECT COUNT(*) as count FROM users');

    return {
      data: users,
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
      message: 'Failed to fetch users',
      code: 'SERVER_ERROR'
    };
  }
}

/**
 * Update user
 */
async function updateUser(userId, updateData) {
  const { role, status, email } = updateData;

  try {
    const db = getDb();

    // Validate role if provided
    if (role && !['admin', 'analyst', 'viewer'].includes(role)) {
      throw {
        status: 400,
        message: 'Invalid role',
        code: 'VALIDATION_ERROR'
      };
    }

    // Validate status if provided
    if (status && !['active', 'inactive'].includes(status)) {
      throw {
        status: 400,
        message: 'Invalid status',
        code: 'VALIDATION_ERROR'
      };
    }

    // Build update query dynamically
    const updates = [];
    const values = [];

    if (role !== undefined) {
      updates.push('role = ?');
      values.push(role);
    }
    if (status !== undefined) {
      updates.push('status = ?');
      values.push(status);
    }
    if (email !== undefined) {
      updates.push('email = ?');
      values.push(email);
    }

    if (updates.length === 0) {
      throw {
        status: 400,
        message: 'No fields to update',
        code: 'VALIDATION_ERROR'
      };
    }

    updates.push('updated_at = CURRENT_TIMESTAMP');
    values.push(userId);

    await db.run(
      `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
      values
    );

    return getUserById(userId);
  } catch (error) {
    if (error.status) throw error;
    throw {
      status: 500,
      message: 'Failed to update user',
      code: 'SERVER_ERROR'
    };
  }
}

module.exports = {
  createUser,
  authenticateUser,
  getUserById,
  getAllUsers,
  updateUser
};
