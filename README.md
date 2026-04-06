# Finance Dashboard Backend

A role-based access control (RBAC) backend system for managing financial records and providing dashboard analytics. Built with Node.js/Express and SQLite.

## Overview

This backend implements a complete finance management system with three user roles (Viewer, Analyst, Admin) and comprehensive financial record management with dashboard analytics capabilities.

### Key Features

✅ **User & Role Management** - Create users with role-based access control  
✅ **Financial Records** - CRUD operations with filtering and search  
✅ **Dashboard Analytics** - Comprehensive summary, trends, and category breakdowns  
✅ **Access Control** - JWT authentication with role-based middleware  
✅ **Data Validation** - Comprehensive input validation and error handling  
✅ **Soft Deletes** - Records are soft-deleted, not permanently removed  

---

## Architecture Overview

### Project Structure

```
finance-backend/
├── src/
│   ├── config/
│   │   └── database.js           # Database connection
│   ├── middleware/
│   │   └── auth.js               # JWT & RBAC middleware
│   ├── services/
│   │   ├── userService.js        # User business logic
│   │   ├── recordService.js      # Financial records logic
│   │   └── analyticsService.js   # Dashboard analytics logic
│   ├── routes/
│   │   ├── authRoutes.js         # Authentication endpoints
│   │   ├── userRoutes.js         # User management endpoints
│   │   ├── recordRoutes.js       # Records CRUD endpoints
│   │   └── dashboardRoutes.js    # Analytics endpoints
│   ├── scripts/
│   │   └── initializeDb.js       # Database seeding
│   └── server.js                 # Main Express app
├── .env                          # Environment variables
├── package.json                  # Dependencies
└── README.md                     # This file
```

### Architecture Design

**Layered Architecture:**
- **Routes Layer** - Handles HTTP requests, calls services
- **Services Layer** - Contains business logic and data processing
- **Middleware Layer** - Authentication, authorization, error handling
- **Database Layer** - SQLite with prepared statements

**Key Design Decisions:**

1. **Separation of Concerns** - Routes handle HTTP, services handle logic
2. **Middleware-based RBAC** - `authorize()` middleware enforces role restrictions
3. **Service-based Logic** - Business logic is in services, reusable across routes
4. **Error Standardization** - Consistent error format across all endpoints
5. **Soft Deletes** - Records are flagged deleted, not removed, for audit trails

---

## Data Model

### Users Table

```sql
CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT (admin|analyst|viewer),
  status TEXT (active|inactive),
  created_at DATETIME,
  updated_at DATETIME
)
```

### Financial Records Table

```sql
CREATE TABLE financial_records (
  id INTEGER PRIMARY KEY,
  user_id INTEGER FOREIGN KEY,
  amount DECIMAL(12,2),
  type TEXT (income|expense),
  category TEXT,
  date DATE,
  notes TEXT,
  is_deleted BOOLEAN,
  created_at DATETIME,
  updated_at DATETIME
)
```

### Audit Logs Table (Optional)

```sql
CREATE TABLE audit_logs (
  id INTEGER PRIMARY KEY,
  user_id INTEGER FOREIGN KEY,
  action TEXT,
  resource TEXT,
  resource_id INTEGER,
  details TEXT,
  timestamp DATETIME
)
```

---

## Role-Based Access Control

### User Roles

| Role | Permissions |
|------|-------------|
| **Viewer** | ❌ Cannot create/modify records, ❌ Cannot view analytics |
| **Analyst** | ✅ View & create records, ✅ View analytics, ❌ Cannot manage users |
| **Admin** | ✅ Full access - manage users, records, and view all data |

### Access Control Rules

1. **Viewers** - Read-only access to public dashboard
2. **Analysts** - Can create/update their own records, view analytics
3. **Admins** - Full CRUD on all records and users, user management

---

## Setup & Installation

### Prerequisites

- Node.js 14+ installed
- npm or yarn

### Installation Steps

1. **Clone/extract the project**

```bash
cd finance-backend
```

2. **Install dependencies**

```bash
npm install
```

3. **Create environment file** (already included as `.env`)

```bash
# .env already contains default configuration
# For production, update:
JWT_SECRET=your_production_secret
NODE_ENV=production
```

4. **Initialize database and seed data**

```bash
npm run init-db
```

This will:
- Create SQLite database at `./data/finance.db`
- Create all required tables
- Seed sample users and data
- Display test credentials

5. **Start the server**

```bash
# Development mode (with auto-reload)
npm run dev

# Production mode
npm start
```

Server will start on `http://localhost:3000`

### Test Credentials

After running `init-db`, use these to test:

**Admin User:**
```
Username: admin_user
Password: admin123
Role: admin
```

**Analyst User:**
```
Username: analyst_user
Password: analyst123
Role: analyst
```

**Viewer User:**
```
Username: viewer_user
Password: viewer123
Role: viewer
```

---

## API Documentation

### Authentication Endpoints

#### POST `/auth/register`

Register a new user.

**Request Body:**
```json
{
  "username": "john_doe",
  "email": "john@example.com",
  "password": "securePass123",
  "role": "viewer"
}
```

**Response (201):**
```json
{
  "status": "success",
  "message": "User created successfully",
  "data": {
    "id": 1,
    "username": "john_doe",
    "email": "john@example.com",
    "role": "viewer",
    "status": "active",
    "created_at": "2024-01-15T10:30:00Z"
  }
}
```

**Error Response (409):**
```json
{
  "status": "error",
  "message": "Username or email already exists",
  "code": "DUPLICATE_USER"
}
```

---

#### POST `/auth/login`

Authenticate user and get JWT token.

**Request Body:**
```json
{
  "username": "analyst_user",
  "password": "analyst123"
}
```

**Response (200):**
```json
{
  "status": "success",
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 2,
      "username": "analyst_user",
      "email": "analyst@finance.com",
      "role": "analyst",
      "status": "active"
    }
  }
}
```

**Usage:** Include token in all subsequent requests:
```
Authorization: Bearer <token>
```

---

### User Management Endpoints

#### GET `/users` (Admin Only)

Get all users with pagination.

**Query Parameters:**
- `limit` - Records per page (default: 50)
- `offset` - Pagination offset (default: 0)

**Response:**
```json
{
  "status": "success",
  "data": [
    {
      "id": 1,
      "username": "admin_user",
      "email": "admin@finance.com",
      "role": "admin",
      "status": "active",
      "created_at": "2024-01-15T10:00:00Z"
    }
  ],
  "pagination": {
    "total": 3,
    "limit": 50,
    "offset": 0,
    "hasMore": false
  }
}
```

---

#### GET `/users/:userId`

Get user details. Users can view themselves; admins can view any user.

**Response:**
```json
{
  "status": "success",
  "data": {
    "id": 2,
    "username": "analyst_user",
    "email": "analyst@finance.com",
    "role": "analyst",
    "status": "active",
    "created_at": "2024-01-15T10:30:00Z",
    "updated_at": "2024-01-15T10:30:00Z"
  }
}
```

---

#### PUT `/users/:userId`

Update user information.

**Request Body:**
```json
{
  "status": "inactive",
  "role": "viewer",
  "email": "newemail@example.com"
}
```

**Rules:**
- Users can update their own email only
- Admins can change role and status
- Non-admins cannot change their own role

---

### Financial Records Endpoints

#### POST `/records` (Analyst/Admin Only)

Create a new financial record.

**Request Body:**
```json
{
  "amount": 1500.50,
  "type": "expense",
  "category": "utilities",
  "date": "2024-02-05",
  "notes": "Monthly electricity bill"
}
```

**Response (201):**
```json
{
  "status": "success",
  "message": "Record created successfully",
  "data": {
    "id": 1,
    "user_id": 2,
    "amount": 1500.50,
    "type": "expense",
    "category": "utilities",
    "date": "2024-02-05",
    "notes": "Monthly electricity bill",
    "is_deleted": 0,
    "created_at": "2024-02-05T12:00:00Z",
    "updated_at": "2024-02-05T12:00:00Z"
  }
}
```

---

#### GET `/records`

Get financial records with filters.

**Query Parameters:**
```
?type=expense
&category=utilities
&startDate=2024-01-01
&endDate=2024-02-28
&minAmount=100
&maxAmount=2000
&limit=50
&offset=0
```

**Response:**
```json
{
  "status": "success",
  "data": [
    {
      "id": 6,
      "user_id": 2,
      "amount": 1500.00,
      "type": "expense",
      "category": "utilities",
      "date": "2024-02-05",
      "notes": "Internet and phone bills",
      "created_at": "2024-02-05T10:00:00Z"
    }
  ],
  "pagination": {
    "total": 2,
    "limit": 50,
    "offset": 0,
    "hasMore": false
  }
}
```

---

#### GET `/records/:recordId`

Get specific record details.

**Response:**
```json
{
  "status": "success",
  "data": {
    "id": 6,
    "user_id": 2,
    "amount": 1500.00,
    "type": "expense",
    "category": "utilities",
    "date": "2024-02-05",
    "notes": "Internet and phone bills",
    "created_at": "2024-02-05T10:00:00Z",
    "updated_at": "2024-02-05T10:00:00Z"
  }
}
```

---

#### PUT `/records/:recordId`

Update a record.

**Request Body (partial update):**
```json
{
  "amount": 1600.00,
  "notes": "Updated amount"
}
```

**Response:**
```json
{
  "status": "success",
  "message": "Record updated successfully",
  "data": { /* updated record */ }
}
```

---

#### DELETE `/records/:recordId`

Soft delete a record (mark as deleted).

**Response (200):**
```json
{
  "status": "success",
  "message": "Record deleted successfully",
  "data": {
    "success": true,
    "message": "Record deleted successfully"
  }
}
```

---

### Dashboard Analytics Endpoints

#### GET `/dashboard/summary`

Get dashboard summary (total income, expenses, balance).

**Response:**
```json
{
  "status": "success",
  "data": {
    "totalIncome": 7000.00,
    "totalExpenses": 3500.00,
    "netBalance": 3500.00,
    "totalRecords": 6,
    "incomeCount": 2,
    "expenseCount": 4
  }
}
```

---

#### GET `/dashboard/categories`

Get category-wise breakdown.

**Query:** `?type=income` (optional, filter by income or expense)

**Response:**
```json
{
  "status": "success",
  "data": [
    {
      "category": "salary",
      "count": 1,
      "total": 5000.00,
      "average": 5000.00,
      "min": 5000.00,
      "max": 5000.00
    },
    {
      "category": "freelance",
      "count": 1,
      "total": 2000.00,
      "average": 2000.00,
      "min": 2000.00,
      "max": 2000.00
    }
  ]
}
```

---

#### GET `/dashboard/trends`

Get monthly or weekly trends.

**Query:** `?period=monthly` (monthly or weekly)

**Response:**
```json
{
  "status": "success",
  "data": [
    {
      "period": "2024-02",
      "income": 2000.00,
      "expenses": 3000.00,
      "net": -1000.00,
      "transactionCount": 4
    },
    {
      "period": "2024-01",
      "income": 5000.00,
      "expenses": 500.00,
      "net": 4500.00,
      "transactionCount": 2
    }
  ]
}
```

---

#### GET `/dashboard/activity`

Get recent activity.

**Query:** `?limit=10` (default: 10, max: 50)

**Response:**
```json
{
  "status": "success",
  "data": [
    {
      "id": 6,
      "amount": 1500.00,
      "type": "expense",
      "category": "utilities",
      "date": "2024-02-05",
      "notes": "Internet and phone bills",
      "createdAt": "2024-02-05T10:00:00Z"
    }
  ]
}
```

---

#### GET `/dashboard/comprehensive`

Get complete dashboard data in one call.

**Response:**
```json
{
  "status": "success",
  "data": {
    "summary": { /* summary data */ },
    "categoryBreakdown": {
      "income": [ /* income categories */ ],
      "expenses": [ /* expense categories */ ]
    },
    "trends": {
      "monthly": [ /* monthly trends */ ]
    },
    "recentActivity": [ /* recent records */ ]
  }
}
```

---

### Health Check

#### GET `/health`

Check if server is running.

**Response:**
```json
{
  "status": "ok",
  "message": "Finance Dashboard Backend is running",
  "timestamp": "2024-02-05T12:00:00Z"
}
```

---

## Error Handling

### Standard Error Response Format

```json
{
  "status": "error",
  "message": "Human-readable error message",
  "code": "ERROR_CODE"
}
```

### Common Status Codes

| Code | Meaning |
|------|---------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request (validation error) |
| 401 | Unauthorized (no token or invalid token) |
| 403 | Forbidden (insufficient permissions) |
| 404 | Not Found |
| 409 | Conflict (duplicate user) |
| 500 | Internal Server Error |

### Common Error Codes

- `VALIDATION_ERROR` - Invalid input data
- `AUTHENTICATION_FAILED` - Wrong credentials
- `INSUFFICIENT_PERMISSIONS` - User doesn't have access
- `RECORD_NOT_FOUND` - Record doesn't exist
- `USER_NOT_FOUND` - User doesn't exist
- `DUPLICATE_USER` - Username/email already exists
- `NOT_AUTHENTICATED` - No token provided
- `SERVER_ERROR` - Internal server error

---

## Testing the API

### Using cURL

**1. Register a user:**
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "test_user",
    "email": "test@example.com",
    "password": "password123",
    "role": "analyst"
  }'
```

**2. Login:**
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "analyst_user",
    "password": "analyst123"
  }'
```

**3. Create a record (use token from login):**
```bash
curl -X POST http://localhost:3000/records \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{
    "amount": 500.00,
    "type": "expense",
    "category": "groceries",
    "date": "2024-02-10",
    "notes": "Weekly shopping"
  }'
```

### Using Postman

1. Import these endpoints
2. In the `Auth` tab, set Bearer token from login response
3. Test each endpoint

---

## Key Design Decisions

### 1. Soft Deletes
Records are marked `is_deleted = 1` instead of permanently removed. This allows for:
- Audit trails
- Data recovery
- Compliance

### 2. JWT Authentication
- Stateless authentication
- Token expires after 24 hours
- Tokens included in all requests

### 3. Service Layer
- Business logic separated from routes
- Reusable across endpoints
- Easier to test and maintain

### 4. Role-Based Middleware
- `authorize(['admin', 'analyst'])` enforces roles
- Applied at route level
- Consistent across application

### 5. Error Standardization
- All errors follow same format
- Unique error codes for frontend handling
- HTTP status codes are meaningful

---

## Assumptions Made

1. **SQLite for Development** - Chosen for simplicity and zero setup
2. **JWT Tokens** - 24-hour expiration, suitable for dashboard UI
3. **User Ownership** - Analysts can only modify their own records
4. **No Physical Deletion** - Records are soft-deleted for compliance
5. **Single Timezone** - All dates handled in UTC
6. **No Rate Limiting** - Can be added for production

---

## Future Enhancements

- [ ] Email verification for registration
- [ ] Password reset functionality
- [ ] Two-factor authentication
- [ ] Rate limiting with Redis
- [ ] Advanced search/full-text search
- [ ] Export records (CSV, PDF)
- [ ] Budget tracking and alerts
- [ ] Recurring transactions
- [ ] Multi-currency support
- [ ] Integration with payment providers

---

## Database Deployment

### Moving to PostgreSQL (Production)

The code is database-agnostic. To switch to PostgreSQL:

1. Replace `sqlite` with `pg` package
2. Update connection in `database.js`
3. Adjust SQL syntax if needed

Example:
```javascript
const { Pool } = require('pg');

const pool = new Pool({
  user: 'postgres',
  password: 'password',
  host: 'localhost',
  port: 5432,
  database: 'finance_db'
});
```

---

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| PORT | Server port | 3000 |
| NODE_ENV | Environment | development |
| DATABASE_PATH | SQLite file path | ./data/finance.db |
| JWT_SECRET | JWT signing key | your_super_secret_jwt_key_change_this_in_production |
| LOG_LEVEL | Logging level | info |

---

## Performance Considerations

1. **Pagination** - All list endpoints support limit/offset
2. **Indexes** - Add indexes on `user_id`, `date`, `type` in production
3. **Connection Pooling** - Use pool for PostgreSQL
4. **Caching** - Dashboard summaries can be cached
5. **Batch Operations** - Support bulk record creation

---

## Troubleshooting

**Q: Database not initialized?**  
A: Run `npm run init-db`

**Q: Port already in use?**  
A: Change PORT in `.env` or kill process on port 3000

**Q: Token expired?**  
A: Login again to get a new token

**Q: Access denied?**  
A: Check user role and endpoint permissions

---

## Support & Documentation

For questions or issues:
1. Check error codes and messages
2. Review API documentation above
3. Check database schema
4. Review role-based access rules

---

## License

ISC

---

## Summary

This backend demonstrates:

✅ **Clean Architecture** - Layered design with clear separation of concerns  
✅ **RBAC Implementation** - Role-based access control at middleware level  
✅ **Comprehensive APIs** - User management, CRUD, and analytics  
✅ **Data Validation** - Input validation on all endpoints  
✅ **Error Handling** - Standardized error responses  
✅ **Database Design** - Proper schema with relationships  
✅ **Business Logic** - Analytics and summary calculations  
✅ **Documentation** - Complete API documentation and setup guide  

The system is ready for integration with a frontend dashboard application!
