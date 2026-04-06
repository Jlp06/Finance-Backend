/**
 * Database Configuration
 * Handles SQLite database connection and initialization
 */

const sqlite3 = require('sqlite3').verbose();
const { open } = require('sqlite');
const path = require('path');
require('dotenv').config();

let db = null;

/**
 * Initialize and get database connection
 * @returns {Promise<Database>} SQLite database instance
 */
async function initializeDb() {
  if (db) {
    return db;
  }

  const dbPath = process.env.DATABASE_PATH || './data/finance.db';

  try {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database
    });

    // Enable foreign keys
    await db.exec('PRAGMA foreign_keys = ON');
    
    console.log(`✓ Database connected: ${dbPath}`);
    return db;
  } catch (error) {
    console.error('✗ Database connection failed:', error.message);
    throw error;
  }
}

/**
 * Get database connection (must be initialized first)
 * @returns {Database} SQLite database instance
 */
function getDb() {
  if (!db) {
    throw new Error('Database not initialized. Call initializeDb() first.');
  }
  return db;
}

/**
 * Close database connection
 */
async function closeDb() {
  if (db) {
    await db.close();
    db = null;
  }
}

module.exports = {
  initializeDb,
  getDb,
  closeDb
};
