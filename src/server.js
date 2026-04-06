/**
 * Finance Dashboard Backend - Main Server
 * Initializes Express app, database, and all routes
 */

const express = require('express');
const path = require('path');
require('dotenv').config();

const { initializeDb } = require('./config/database');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const recordRoutes = require('./routes/recordRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());

// Request logging middleware (simple)
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Finance Dashboard Backend is running',
    timestamp: new Date().toISOString()
  });
});

// API Routes
app.use('/auth', authRoutes);
app.use('/users', userRoutes);
app.use('/records', recordRoutes);
app.use('/dashboard', dashboardRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    status: 'error',
    message: 'Endpoint not found',
    code: 'NOT_FOUND',
    path: req.path
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    status: 'error',
    message: 'Internal server error',
    code: 'SERVER_ERROR'
  });
});

// Initialize database and start server
async function startServer() {
  try {
    // Initialize database
    await initializeDb();
    console.log('✓ Database initialized');

    // Start server
    app.listen(PORT, () => {
      console.log(`\n✓ Server running on http://localhost:${PORT}`);
      console.log('\n=== Available Endpoints ===');
      console.log('Authentication:');
      console.log('  POST   /auth/register');
      console.log('  POST   /auth/login');
      console.log('\nUser Management:');
      console.log('  GET    /users');
      console.log('  GET    /users/:userId');
      console.log('  PUT    /users/:userId');
      console.log('\nFinancial Records:');
      console.log('  GET    /records');
      console.log('  POST   /records');
      console.log('  GET    /records/:recordId');
      console.log('  PUT    /records/:recordId');
      console.log('  DELETE /records/:recordId');
      console.log('\nDashboard Analytics:');
      console.log('  GET    /dashboard/summary');
      console.log('  GET    /dashboard/categories');
      console.log('  GET    /dashboard/trends');
      console.log('  GET    /dashboard/activity');
      console.log('  GET    /dashboard/comprehensive');
      console.log('\nOther:');
      console.log('  GET    /health');
      console.log('\n');
    });
  } catch (error) {
    console.error('✗ Failed to start server:', error.message);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n\nShutting down gracefully...');
  process.exit(0);
});

// Start the server
startServer();

module.exports = app;
