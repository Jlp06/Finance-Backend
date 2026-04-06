# API Testing Guide

Complete guide to test all endpoints with real examples.

## Setup

1. Start the server: `npm run dev`
2. Initialize database: `npm run init-db`
3. Use test credentials from the seeding output

## Using Postman

1. Create new collection
2. Set base URL to `http://localhost:3000`
3. Create these folder structure:
   - Authentication
   - User Management
   - Financial Records
   - Dashboard Analytics

4. In each request, add variable:
   - Go to Variables tab
   - Add: `token` (will be set after login)

---

## Testing Workflow

### Phase 1: Authentication

#### 1.1 Login as Analyst

**Endpoint:** `POST /auth/login`

**Headers:**
```
Content-Type: application/json
```

**Body:**
```json
{
  "username": "analyst_user",
  "password": "analyst123"
}
```

**Expected Response (200):**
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

**✓ Copy the token for other requests**

---

#### 1.2 Register New User

**Endpoint:** `POST /auth/register`

**Body:**
```json
{
  "username": "newuser",
  "email": "newuser@example.com",
  "password": "password123",
  "role": "viewer"
}
```

**Expected Response (201):**
```json
{
  "status": "success",
  "message": "User created successfully",
  "data": {
    "id": 4,
    "username": "newuser",
    "email": "newuser@example.com",
    "role": "viewer",
    "status": "active",
    "created_at": "2024-02-10T10:00:00Z"
  }
}
```

---

### Phase 2: User Management (Admin Functions)

#### 2.1 Login as Admin

**Endpoint:** `POST /auth/login`

**Body:**
```json
{
  "username": "admin_user",
  "password": "admin123"
}
```

**✓ Copy admin token**

---

#### 2.2 Get All Users

**Endpoint:** `GET /users?limit=50&offset=0`

**Headers:**
```
Authorization: Bearer {admin_token}
```

**Expected Response (200):**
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
    },
    {
      "id": 2,
      "username": "analyst_user",
      "email": "analyst@finance.com",
      "role": "analyst",
      "status": "active",
      "created_at": "2024-01-15T10:30:00Z"
    }
  ],
  "pagination": {
    "total": 4,
    "limit": 50,
    "offset": 0,
    "hasMore": false
  }
}
```

---

#### 2.3 Get Specific User

**Endpoint:** `GET /users/2`

**Headers:**
```
Authorization: Bearer {admin_token}
```

**Expected Response (200):**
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

#### 2.4 Update User (Change Role)

**Endpoint:** `PUT /users/4`

**Headers:**
```
Authorization: Bearer {admin_token}
Content-Type: application/json
```

**Body:**
```json
{
  "role": "analyst",
  "status": "active"
}
```

**Expected Response (200):**
```json
{
  "status": "success",
  "message": "User updated successfully",
  "data": {
    "id": 4,
    "username": "newuser",
    "email": "newuser@example.com",
    "role": "analyst",
    "status": "active",
    "created_at": "2024-02-10T10:00:00Z",
    "updated_at": "2024-02-10T10:30:00Z"
  }
}
```

---

### Phase 3: Financial Records (Analyst Functions)

#### 3.1 Create Record

**Endpoint:** `POST /records`

**Headers:**
```
Authorization: Bearer {analyst_token}
Content-Type: application/json
```

**Body:**
```json
{
  "amount": 250.50,
  "type": "expense",
  "category": "groceries",
  "date": "2024-02-10",
  "notes": "Weekly grocery shopping at farmers market"
}
```

**Expected Response (201):**
```json
{
  "status": "success",
  "message": "Record created successfully",
  "data": {
    "id": 7,
    "user_id": 2,
    "amount": 250.50,
    "type": "expense",
    "category": "groceries",
    "date": "2024-02-10",
    "notes": "Weekly grocery shopping at farmers market",
    "is_deleted": 0,
    "created_at": "2024-02-10T12:00:00Z",
    "updated_at": "2024-02-10T12:00:00Z"
  }
}
```

**✓ Note the record ID (7) for other operations**

---

#### 3.2 Get All Records

**Endpoint:** `GET /records?limit=50&offset=0`

**Headers:**
```
Authorization: Bearer {analyst_token}
```

**Expected Response (200):**
```json
{
  "status": "success",
  "data": [
    {
      "id": 7,
      "user_id": 2,
      "amount": 250.50,
      "type": "expense",
      "category": "groceries",
      "date": "2024-02-10",
      "notes": "Weekly grocery shopping",
      "created_at": "2024-02-10T12:00:00Z"
    }
  ],
  "pagination": {
    "total": 7,
    "limit": 50,
    "offset": 0,
    "hasMore": false
  }
}
```

---

#### 3.3 Get Records with Filters

**Endpoint:** `GET /records?type=expense&category=groceries&startDate=2024-01-01&endDate=2024-12-31`

**Headers:**
```
Authorization: Bearer {analyst_token}
```

**Expected Response:** Only groceries expenses

---

#### 3.4 Get Specific Record

**Endpoint:** `GET /records/7`

**Headers:**
```
Authorization: Bearer {analyst_token}
```

**Expected Response (200):**
```json
{
  "status": "success",
  "data": {
    "id": 7,
    "user_id": 2,
    "amount": 250.50,
    "type": "expense",
    "category": "groceries",
    "date": "2024-02-10",
    "notes": "Weekly grocery shopping",
    "is_deleted": 0,
    "created_at": "2024-02-10T12:00:00Z",
    "updated_at": "2024-02-10T12:00:00Z"
  }
}
```

---

#### 3.5 Update Record

**Endpoint:** `PUT /records/7`

**Headers:**
```
Authorization: Bearer {analyst_token}
Content-Type: application/json
```

**Body:**
```json
{
  "amount": 275.00,
  "notes": "Updated: Added extra items"
}
```

**Expected Response (200):**
```json
{
  "status": "success",
  "message": "Record updated successfully",
  "data": {
    "id": 7,
    "user_id": 2,
    "amount": 275.00,
    "type": "expense",
    "category": "groceries",
    "date": "2024-02-10",
    "notes": "Updated: Added extra items",
    "created_at": "2024-02-10T12:00:00Z",
    "updated_at": "2024-02-10T13:00:00Z"
  }
}
```

---

#### 3.6 Delete Record

**Endpoint:** `DELETE /records/7`

**Headers:**
```
Authorization: Bearer {analyst_token}
```

**Expected Response (200):**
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

**Note:** Record is soft-deleted, can verify with GET /records (won't appear)

---

### Phase 4: Dashboard Analytics

#### 4.1 Get Summary

**Endpoint:** `GET /dashboard/summary`

**Headers:**
```
Authorization: Bearer {analyst_token}
```

**Expected Response (200):**
```json
{
  "status": "success",
  "data": {
    "totalIncome": 7000.00,
    "totalExpenses": 3525.50,
    "netBalance": 3474.50,
    "totalRecords": 5,
    "incomeCount": 2,
    "expenseCount": 3
  }
}
```

---

#### 4.2 Get Category Breakdown

**Endpoint:** `GET /dashboard/categories`

**Headers:**
```
Authorization: Bearer {analyst_token}
```

**Expected Response (200):**
```json
{
  "status": "success",
  "data": [
    {
      "category": "utilities",
      "count": 2,
      "total": 2700.00,
      "average": 1350.00,
      "min": 1200.00,
      "max": 1500.00
    },
    {
      "category": "groceries",
      "count": 1,
      "total": 275.00,
      "average": 275.00,
      "min": 275.00,
      "max": 275.00
    },
    {
      "category": "entertainment",
      "count": 1,
      "total": 500.00,
      "average": 500.00,
      "min": 500.00,
      "max": 500.00
    }
  ]
}
```

---

#### 4.3 Get Category Breakdown (Income Only)

**Endpoint:** `GET /dashboard/categories?type=income`

**Headers:**
```
Authorization: Bearer {analyst_token}
```

**Expected Response:** Only income categories

---

#### 4.4 Get Monthly Trends

**Endpoint:** `GET /dashboard/trends?period=monthly`

**Headers:**
```
Authorization: Bearer {analyst_token}
```

**Expected Response (200):**
```json
{
  "status": "success",
  "data": [
    {
      "period": "2024-02",
      "income": 0.00,
      "expenses": 275.00,
      "net": -275.00,
      "transactionCount": 1
    },
    {
      "period": "2024-01",
      "income": 7000.00,
      "expenses": 3250.00,
      "net": 3750.00,
      "transactionCount": 4
    }
  ]
}
```

---

#### 4.5 Get Weekly Trends

**Endpoint:** `GET /dashboard/trends?period=weekly`

**Headers:**
```
Authorization: Bearer {analyst_token}
```

**Expected Response:** Weekly breakdown

---

#### 4.6 Get Recent Activity

**Endpoint:** `GET /dashboard/activity?limit=5`

**Headers:**
```
Authorization: Bearer {analyst_token}
```

**Expected Response (200):**
```json
{
  "status": "success",
  "data": [
    {
      "id": 4,
      "amount": 500.00,
      "type": "expense",
      "category": "entertainment",
      "date": "2024-01-25",
      "notes": "Movie tickets and dinner",
      "createdAt": "2024-01-25T18:00:00Z"
    },
    {
      "id": 3,
      "amount": 800.00,
      "type": "expense",
      "category": "groceries",
      "date": "2024-01-20",
      "notes": "Weekly grocery shopping",
      "createdAt": "2024-01-20T16:30:00Z"
    }
  ]
}
```

---

#### 4.7 Get Comprehensive Dashboard

**Endpoint:** `GET /dashboard/comprehensive`

**Headers:**
```
Authorization: Bearer {analyst_token}
```

**Expected Response (200):**
```json
{
  "status": "success",
  "data": {
    "summary": {
      "totalIncome": 7000.00,
      "totalExpenses": 3525.50,
      "netBalance": 3474.50,
      "totalRecords": 5,
      "incomeCount": 2,
      "expenseCount": 3
    },
    "categoryBreakdown": {
      "income": [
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
      ],
      "expenses": [
        {
          "category": "utilities",
          "count": 2,
          "total": 2700.00,
          "average": 1350.00,
          "min": 1200.00,
          "max": 1500.00
        }
      ]
    },
    "trends": {
      "monthly": [
        {
          "period": "2024-02",
          "income": 0.00,
          "expenses": 275.00,
          "net": -275.00,
          "transactionCount": 1
        }
      ]
    },
    "recentActivity": [
      {
        "id": 7,
        "amount": 275.00,
        "type": "expense",
        "category": "groceries",
        "date": "2024-02-10",
        "notes": "Weekly grocery shopping",
        "createdAt": "2024-02-10T12:00:00Z"
      }
    ]
  }
}
```

---

## Error Testing

### Test 1: Missing Authentication

**Endpoint:** `GET /records`

**Headers:** (no Authorization header)

**Expected Response (401):**
```json
{
  "status": "error",
  "message": "Access denied. No token provided.",
  "code": "NO_TOKEN"
}
```

---

### Test 2: Invalid Token

**Endpoint:** `GET /records`

**Headers:**
```
Authorization: Bearer invalid_token_here
```

**Expected Response (403):**
```json
{
  "status": "error",
  "message": "Invalid token",
  "code": "INVALID_TOKEN"
}
```

---

### Test 3: Insufficient Permissions (Viewer trying to create)

**Login as viewer first, then:**

**Endpoint:** `POST /records`

**Headers:**
```
Authorization: Bearer {viewer_token}
Content-Type: application/json
```

**Body:**
```json
{
  "amount": 100,
  "type": "expense",
  "category": "food",
  "date": "2024-02-10"
}
```

**Expected Response (403):**
```json
{
  "status": "error",
  "message": "Access denied. Required role(s): analyst, admin",
  "code": "INSUFFICIENT_PERMISSIONS",
  "requiredRoles": ["analyst", "admin"],
  "userRole": "viewer"
}
```

---

### Test 4: Validation Error

**Endpoint:** `POST /records`

**Headers:**
```
Authorization: Bearer {analyst_token}
Content-Type: application/json
```

**Body:**
```json
{
  "amount": -100,
  "type": "invalid_type",
  "category": "food"
}
```

**Expected Response (400):**
```json
{
  "status": "error",
  "message": "Type must be either \"income\" or \"expense\"",
  "code": "VALIDATION_ERROR"
}
```

---

### Test 5: Record Not Found

**Endpoint:** `GET /records/99999`

**Headers:**
```
Authorization: Bearer {analyst_token}
```

**Expected Response (404):**
```json
{
  "status": "error",
  "message": "Record not found",
  "code": "RECORD_NOT_FOUND"
}
```

---

### Test 6: Duplicate User Registration

**Endpoint:** `POST /auth/register`

**Body:**
```json
{
  "username": "analyst_user",
  "email": "newexample@test.com",
  "password": "password123"
}
```

**Expected Response (409):**
```json
{
  "status": "error",
  "message": "Username or email already exists",
  "code": "DUPLICATE_USER"
}
```

---

## Test Scenarios

### Scenario 1: Admin Managing Users

1. Login as admin
2. Get all users
3. Update a user's role
4. Verify update was successful

### Scenario 2: Analyst Recording Transactions

1. Login as analyst
2. Create 5 records (income and expenses)
3. Filter records by type
4. View dashboard summary

### Scenario 3: Access Control

1. Login as viewer
2. Try to create a record (should fail)
3. Try to view dashboard (should fail)
4. Login as analyst
5. Both should succeed

### Scenario 4: Complete Workflow

1. Register new user
2. Login with new user
3. Create financial record
4. View personal dashboard
5. Admin updates user role
6. Verify new permissions work

---

## cURL Command Reference

### Quick Commands

```bash
# Login
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"analyst_user","password":"analyst123"}'

# Get records (replace TOKEN)
curl http://localhost:3000/records \
  -H "Authorization: Bearer TOKEN"

# Create record
curl -X POST http://localhost:3000/records \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"amount":100,"type":"expense","category":"food","date":"2024-02-10"}'

# Get dashboard summary
curl http://localhost:3000/dashboard/summary \
  -H "Authorization: Bearer TOKEN"
```

---

## Postman Tips

1. **Use Environment Variables:**
   - Create variable: `token`
   - Set it from login response
   - Use `{{token}}` in Authorization header

2. **Create Test Scripts:**
   ```javascript
   // In Tests tab, capture token
   var jsonData = pm.response.json();
   pm.environment.set("token", jsonData.data.token);
   ```

3. **Save Collections** for reuse

---

**Happy Testing! 🚀**

Use this guide to verify all API functionality before deployment.
