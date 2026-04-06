/**
 * Database Initialization Script
 * Creates tables and seeds sample data for development
 * Run: node src/scripts/initializeDb.js
 */

const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const dbPath = process.env.DATABASE_PATH || './data/finance.db';

// Create data directory if it doesn't exist
const fs = require('fs');
const dataDir = path.dirname(dbPath);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new sqlite3.Database(dbPath);

const initDatabase = () => {
  db.serialize(() => {
    console.log('Creating tables...');

    // USERS table
    db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'viewer',
        status TEXT NOT NULL DEFAULT 'active',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT valid_role CHECK(role IN ('admin', 'analyst', 'viewer')),
        CONSTRAINT valid_status CHECK(status IN ('active', 'inactive'))
      )
    `);

    // FINANCIAL_RECORDS table
    db.run(`
      CREATE TABLE IF NOT EXISTS financial_records (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        amount DECIMAL(12, 2) NOT NULL,
        type TEXT NOT NULL,
        category TEXT NOT NULL,
        date DATE NOT NULL,
        notes TEXT,
        is_deleted BOOLEAN DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id),
        CONSTRAINT valid_type CHECK(type IN ('income', 'expense'))
      )
    `);

    // AUDIT_LOG table (optional, for tracking changes)
    db.run(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        action TEXT NOT NULL,
        resource TEXT NOT NULL,
        resource_id INTEGER,
        details TEXT,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `);

    console.log('Tables created successfully!');
    console.log('Seeding sample data...');

    // Seed users
    const hashedPasswordAdmin = bcrypt.hashSync('admin123', 10);
    const hashedPasswordAnalyst = bcrypt.hashSync('analyst123', 10);
    const hashedPasswordViewer = bcrypt.hashSync('viewer123', 10);

    const seedUsers = [
      {
        username: 'admin_user',
        email: 'admin@finance.com',
        password_hash: hashedPasswordAdmin,
        role: 'admin',
        status: 'active'
      },
      {
        username: 'analyst_user',
        email: 'analyst@finance.com',
        password_hash: hashedPasswordAnalyst,
        role: 'analyst',
        status: 'active'
      },
      {
        username: 'viewer_user',
        email: 'viewer@finance.com',
        password_hash: hashedPasswordViewer,
        role: 'viewer',
        status: 'active'
      }
    ];

    const insertUserStmt = db.prepare(`
      INSERT INTO users (username, email, password_hash, role, status)
      VALUES (?, ?, ?, ?, ?)
    `);

    seedUsers.forEach(user => {
      insertUserStmt.run(
        user.username,
        user.email,
        user.password_hash,
        user.role,
        user.status
      );
    });
    insertUserStmt.finalize();

    // Seed financial records for analyst_user (user_id = 2)
    const seedRecords = [
      {
        user_id: 2,
        amount: 5000.00,
        type: 'income',
        category: 'salary',
        date: '2024-01-15',
        notes: 'Monthly salary'
      },
      {
        user_id: 2,
        amount: 1200.00,
        type: 'expense',
        category: 'utilities',
        date: '2024-01-18',
        notes: 'Electricity and water bills'
      },
      {
        user_id: 2,
        amount: 800.00,
        type: 'expense',
        category: 'groceries',
        date: '2024-01-20',
        notes: 'Weekly grocery shopping'
      },
      {
        user_id: 2,
        amount: 500.00,
        type: 'expense',
        category: 'entertainment',
        date: '2024-01-25',
        notes: 'Movie tickets and dinner'
      },
      {
        user_id: 2,
        amount: 2000.00,
        type: 'income',
        category: 'freelance',
        date: '2024-02-01',
        notes: 'Freelance project payment'
      },
      {
        user_id: 2,
        amount: 1500.00,
        type: 'expense',
        category: 'utilities',
        date: '2024-02-05',
        notes: 'Internet and phone bills'
      }
    ];

    const insertRecordStmt = db.prepare(`
      INSERT INTO financial_records (user_id, amount, type, category, date, notes)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    seedRecords.forEach(record => {
      insertRecordStmt.run(
        record.user_id,
        record.amount,
        record.type,
        record.category,
        record.date,
        record.notes
      );
    });
    insertRecordStmt.finalize();

    console.log('Sample data seeded successfully!');
    console.log('\n=== Test Credentials ===');
    console.log('Admin User:');
    console.log('  Username: admin_user');
    console.log('  Password: admin123');
    console.log('  Role: admin\n');
    console.log('Analyst User:');
    console.log('  Username: analyst_user');
    console.log('  Password: analyst123');
    console.log('  Role: analyst\n');
    console.log('Viewer User:');
    console.log('  Username: viewer_user');
    console.log('  Password: viewer123');
    console.log('  Role: viewer\n');
  });

  db.close(() => {
    console.log('Database initialization complete!');
    process.exit(0);
  });
};

initDatabase();
