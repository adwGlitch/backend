# IEDC Website Backend API

A production-ready RESTful backend built with Node.js, Express.js, and Firebase Firestore (using Firebase Admin SDK). Includes JWT-based authorization, role-based access control, transaction-safe registration booking, and automated testing capabilities.

---

## 🛠️ Tech Stack
* **Runtime**: Node.js
* **Framework**: Express.js
* **Database**: Firebase Firestore (via `firebase-admin`)
* **Security**: JSON Web Tokens (`jsonwebtoken`), Password Hashing (`bcryptjs`)
* **Validation**: Input sanity verification (`express-validator`)
* **Dev Tools**: Live-reload in development (`nodemon`)

---

## 🚀 Setup & Installation

### 1. Clone & Install Dependencies
Navigate to the root directory and run:
```bash
npm install
```

### 2. Configure Environment Variables
Copy the template environment configuration to `.env`:
```bash
cp .env.example .env
```
Fill out the variables inside `.env`:
```env
PORT=5000
NODE_ENV=development
JWT_SECRET=your_jwt_signing_secret_here
JWT_EXPIRES_IN=24h

# Seeding configurations
SEED_ADMIN_EMAIL=admin@iedc.org
SEED_ADMIN_PASSWORD=Admin@123
SEED_ADMIN_NAME=IEDC Administrator

# Firebase Option A: Service account JSON key path
FIREBASE_SERVICE_ACCOUNT_PATH=path/to/serviceAccountKey.json
```

### 3. Firebase Configuration
To configure database connection:
1. Go to [Firebase Console](https://console.firebase.google.com/).
2. Create/select your project and navigate to **Project Settings** > **Service accounts**.
3. Click **Generate new private key**, download the JSON file, and save it in your project workspace.
4. Set `FIREBASE_SERVICE_ACCOUNT_PATH` in `.env` to point to the file path.

> [!TIP]
> **Developer Sandbox Fallback**: If no Firebase credentials are provided, the API automatically falls back to an **In-Memory Mock Firestore** so that you can develop, test, and run the server immediately without any external dependency!

### 4. Seed Admin Account
To create the default admin account in your database:
```bash
npm run seed
```

### 5. Running the Application
* **Development Mode** (with automatic restart on code changes):
  ```bash
  npm run dev
  ```
* **Production Mode**:
  ```bash
  npm run start
  ```

---

## 🧪 Running Integration Tests
We've included a comprehensive integration test suite. This starts the backend and validates all 12 core endpoint routines (including authentications, role constraints, and transaction bookings) on an in-memory database configuration.
Run the tests with:
```bash
npm run test:api
```

---

## 📂 Project Structure
```
backend/
├── config/
│   └── firebase.js          # Firebase connection & Mock database logic
├── middleware/
│   ├── authMiddleware.js    # JWT verifying & role guards
│   ├── validationMiddleware.js # Input sanitizing rules
│   └── errorMiddleware.js   # Global error catcher
├── models/
│   ├── userModel.js         # User model mapper
│   ├── adminModel.js        # Admin model mapper
│   ├── eventModel.js        # Event model mapper
│   └── registrationModel.js # Registration booking mapper
├── services/
│   ├── authService.js       # Authentication service
│   ├── eventService.js      # CRUD events service
│   ├── registrationService.js # Booking transactions service
│   └── dashboardService.js  # Analytics count service
├── controllers/
│   ├── authController.js    # Auth endpoint controllers
│   ├── eventController.js   # Event endpoint controllers
│   ├── registrationController.js # Registration controllers
│   └── dashboardController.js  # Admin metrics controller
├── routes/
│   ├── authRoutes.js        # /api/auth routes
│   ├── eventRoutes.js       # /api/events routes
│   ├── registrationRoutes.js # /api/registrations routes
│   ├── dashboardRoutes.js   # /api/dashboard routes
│   └── index.js             # Route combiner index
├── scripts/
│   ├── seedAdmin.js         # Default admin seeder
│   └── testEndpoints.js     # Programmatic API testing suite
├── .env.example             # Env template
├── server.js                # App startup entrypoint
└── package.json             # NPM dependencies & scripts
```

---

## 📖 API Documentation & Samples

### 🔑 Authentication

#### 1. Register User
Creates a new standard user account.
* **Endpoint**: `POST /api/auth/register`
* **Request Body**:
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123"
}
```
* **Response (201 Created)**:
```json
{
  "success": true,
  "message": "Registration successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsIn...",
    "user": {
      "id": "uDk92Ksls",
      "name": "John Doe",
      "email": "john@example.com",
      "role": "user"
    }
  }
}
```

#### 2. User / Admin Login
Unified login endpoint. Checks the `admins` collection first, then falls back to `users`. Returns appropriate JWT role.
* **Endpoint**: `POST /api/auth/login`
* **Request Body**:
```json
{
  "email": "admin@iedc.org",
  "password": "Admin@123"
}
```
* **Response (200 OK)**:
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsIn...",
    "user": {
      "id": "test-admin-id",
      "name": "IEDC Administrator",
      "email": "admin@iedc.org",
      "role": "admin"
    }
  }
}
```

---

### 📅 Events

#### 1. View Available Events (Public)
Retrieve all scheduled events.
* **Endpoint**: `GET /api/events`
* **Headers**: None
* **Response (200 OK)**:
```json
{
  "success": true,
  "data": [
    {
      "id": "evt_001",
      "title": "IEDC Summit 2026",
      "description": "Annual entrepreneurship summit",
      "date": "2026-10-15",
      "time": "09:00",
      "venue": "Main Auditorium",
      "capacity": 100,
      "registeredCount": 0,
      "createdAt": "2026-06-11T11:27:00.000Z",
      "updatedAt": "2026-06-11T11:27:00.000Z"
    }
  ]
}
```

#### 2. View Event Details (Public)
* **Endpoint**: `GET /api/events/:id`
* **Headers**: None
* **Response (200 OK)**:
```json
{
  "success": true,
  "data": {
    "id": "evt_001",
    "title": "IEDC Summit 2026",
    "description": "Annual entrepreneurship summit",
    "date": "2026-10-15",
    "time": "09:00",
    "venue": "Main Auditorium",
    "capacity": 100,
    "registeredCount": 0,
    "createdAt": "2026-06-11T11:27:00.000Z",
    "updatedAt": "2026-06-11T11:27:00.000Z"
  }
}
```

#### 3. Create Event (Admin Only)
* **Endpoint**: `POST /api/events`
* **Headers**: `Authorization: Bearer <ADMIN_JWT_TOKEN>`
* **Request Body**:
```json
{
  "title": "Startup Pitch Deck Workshop",
  "description": "Learn how to build a winning pitch deck.",
  "date": "2026-06-25",
  "time": "14:00",
  "venue": "Seminar Hall A",
  "capacity": 50
}
```
* **Response (201 Created)**:
```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": "evt_002",
    "title": "Startup Pitch Deck Workshop",
    "description": "Learn how to build a winning pitch deck.",
    "date": "2026-06-25",
    "time": "14:00",
    "venue": "Seminar Hall A",
    "capacity": 50,
    "registeredCount": 0,
    "createdAt": "2026-06-11T11:28:00.000Z",
    "updatedAt": "2026-06-11T11:28:00.000Z"
  }
}
```

#### 4. Edit Event (Admin Only)
* **Endpoint**: `PUT /api/events/:id`
* **Headers**: `Authorization: Bearer <ADMIN_JWT_TOKEN>`
* **Request Body**:
```json
{
  "title": "Startup Pitch Deck Workshop (Updated)",
  "description": "Master class on building investor pitch decks.",
  "date": "2026-06-25",
  "time": "15:00",
  "venue": "Seminar Hall B",
  "capacity": 60
}
```
* **Response (200 OK)**:
```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": "evt_002",
    "title": "Startup Pitch Deck Workshop (Updated)",
    "description": "Master class on building investor pitch decks.",
    "date": "2026-06-25",
    "time": "15:00",
    "venue": "Seminar Hall B",
    "capacity": 60,
    "registeredCount": 0,
    "createdAt": "2026-06-11T11:28:00.000Z",
    "updatedAt": "2026-06-11T11:29:00.000Z"
  }
}
```

#### 5. Delete Event (Admin Only)
* **Endpoint**: `DELETE /api/events/:id`
* **Headers**: `Authorization: Bearer <ADMIN_JWT_TOKEN>`
* **Response (200 OK)**:
```json
{
  "success": true,
  "message": "Event and associated registrations deleted",
  "data": {
    "id": "evt_002"
  }
}
```

---

### 📝 Registrations

#### 1. Register for an Event (User Only)
Applies a transaction-safe event registration. Checks capacity limits and prevents double booking.
* **Endpoint**: `POST /api/registrations`
* **Headers**: `Authorization: Bearer <USER_JWT_TOKEN>`
* **Request Body**:
```json
{
  "eventId": "evt_001"
}
```
* **Response (201 Created)**:
```json
{
  "success": true,
  "message": "Event registration application submitted successfully",
  "data": {
    "id": "reg_001",
    "eventId": "evt_001",
    "userId": "uDk92Ksls",
    "userName": "John Doe",
    "userEmail": "john@example.com",
    "eventTitle": "IEDC Summit 2026",
    "status": "pending",
    "registeredAt": "2026-06-11T11:30:00.000Z"
  }
}
```

#### 2. Get Registrations
* **Endpoint**: `GET /api/registrations`
* **Headers**: `Authorization: Bearer <JWT_TOKEN>`
* **Behavior**:
  * **Admins**: Returns **all** registrations logs in the system (can filter via query params: `?userId=...` or `?eventId=...`).
  * **Users**: Ignores filters and returns **only** registrations that belong to the logged-in user.
* **Response (200 OK)**:
```json
{
  "success": true,
  "data": [
    {
      "id": "reg_001",
      "eventId": "evt_001",
      "userId": "uDk92Ksls",
      "userName": "John Doe",
      "userEmail": "john@example.com",
      "eventTitle": "IEDC Summit 2026",
      "status": "pending",
      "registeredAt": "2026-06-11T11:30:00.000Z"
    }
  ]
}
```

#### 3. Update Registration Status (Admin Only)
Approve or reject event applications. Status transitions to `rejected` release capacity seats immediately.
* **Endpoint**: `PUT /api/registrations/:id/status`
* **Headers**: `Authorization: Bearer <ADMIN_JWT_TOKEN>`
* **Request Body**:
```json
{
  "status": "approved"
}
```
* **Response (200 OK)**:
```json
{
  "success": true,
  "message": "Registration status successfully updated to 'approved'",
  "data": {
    "id": "reg_001",
    "eventId": "evt_001",
    "userId": "uDk92Ksls",
    "userName": "John Doe",
    "userEmail": "john@example.com",
    "eventTitle": "IEDC Summit 2026",
    "status": "approved",
    "registeredAt": "2026-06-11T11:30:00.000Z"
  }
}
```

---

### 📊 Dashboard

#### 1. Get Metrics (Admin Only)
Retrieves aggregated statistical summaries.
* **Endpoint**: `GET /api/dashboard`
* **Headers**: `Authorization: Bearer <ADMIN_JWT_TOKEN>`
* **Response (200 OK)**:
```json
{
  "success": true,
  "data": {
    "totalUsers": 120,
    "totalEvents": 15,
    "totalRegistrations": 340
  }
}
```
