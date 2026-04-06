/**
 * Authentication Routes
 * POST /auth/register - Register new user
 * POST /auth/login - Login user
 */

const express = require('express');
const userService = require('../services/userService');

const router = express.Router();

/**
 * POST /auth/register
 * Register a new user
 * 
 * Body: {
 *   "username": "john_doe",
 *   "email": "john@example.com",
 *   "password": "securePassword123",
 *   "role": "viewer" // optional, defaults to viewer
 * }
 */
router.post('/register', async (req, res) => {
  try {
    const { username, email, password, role } = req.body;

    const user = await userService.createUser({
      username,
      email,
      password,
      role: role || 'viewer',
      status: 'active'
    });

    res.status(201).json({
      status: 'success',
      message: 'User created successfully',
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
 * POST /auth/login
 * Authenticate user and return JWT token
 * 
 * Body: {
 *   "username": "john_doe",
 *   "password": "securePassword123"
 * }
 * 
 * Response: {
 *   "token": "eyJhbGciOiJIUzI1NiIs...",
 *   "user": { ... }
 * }
 */
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    const result = await userService.authenticateUser(username, password);

    res.status(200).json({
      status: 'success',
      message: 'Login successful',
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
