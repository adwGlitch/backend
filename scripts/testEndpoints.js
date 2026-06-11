const http = require('http');
const app = require('../server');
const { db } = require('../config/firebase');
const bcrypt = require('bcryptjs');

const PORT = 5055;
let server;

/**
 * Utility helper to send HTTP request
 */
const makeRequest = (method, path, body = null, token = null) => {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: PORT,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      }
    };

    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve({ status: res.statusCode, body: parsed });
        } catch (err) {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
};

const runTests = async () => {
  console.log("\n==========================================");
  console.log("    STARTING ENDPOINT INTEGRATION TESTS   ");
  console.log("==========================================\n");

  console.log("[Test Setup] Seeding test administrator...");
  const adminPassword = await bcrypt.hash('Admin@123', 10);
  await db.collection('admins').doc('test-admin-id').set({
    name: 'Test Administrator',
    email: 'admin@iedc.org',
    password: adminPassword,
    role: 'admin',
    createdAt: new Date(),
  });
  console.log("[Test Setup] Admin seeded.");

  let userToken = '';
  let adminToken = '';
  let createdEventId = '';
  let registrationId = '';

  try {
    // 1. Health Check
    console.log("\n[Test 1] GET / - Base Health Check");
    const health = await makeRequest('GET', '/');
    if (health.status !== 200 || !health.body.success) {
      throw new Error(`Health check failed: ${JSON.stringify(health)}`);
    }
    console.log("  => Success: Health check response valid");

    // 2. User Registration
    console.log("\n[Test 2] POST /api/auth/register - Register New User");
    const register = await makeRequest('POST', '/api/auth/register', {
      name: 'John Doe',
      email: 'john.doe@example.com',
      password: 'password123'
    });
    if (register.status !== 201 || !register.body.success) {
      throw new Error(`Registration failed: ${JSON.stringify(register)}`);
    }
    console.log("  => Success: Registered user john.doe@example.com");

    // 3. User Login
    console.log("\n[Test 3] POST /api/auth/login - User Login");
    const login = await makeRequest('POST', '/api/auth/login', {
      email: 'john.doe@example.com',
      password: 'password123'
    });
    if (login.status !== 200 || !login.body.success) {
      throw new Error(`User login failed: ${JSON.stringify(login)}`);
    }
    userToken = login.body.data.token;
    console.log("  => Success: Received JWT Token for User");

    // 4. Admin Login
    console.log("\n[Test 4] POST /api/auth/login - Admin Login");
    const adminLogin = await makeRequest('POST', '/api/auth/login', {
      email: 'admin@iedc.org',
      password: 'Admin@123'
    });
    if (adminLogin.status !== 200 || !adminLogin.body.success) {
      throw new Error(`Admin login failed: ${JSON.stringify(adminLogin)}`);
    }
    adminToken = adminLogin.body.data.token;
    console.log("  => Success: Received JWT Token for Admin");

    // 5. Create Event (User role - should fail with 403 Forbidden)
    console.log("\n[Test 5] POST /api/events - Create Event as regular User (Forbidden)");
    const createEventForbidden = await makeRequest('POST', '/api/events', {
      title: 'IEDC Summit 2026',
      description: 'Annual entrepreneurship summit',
      date: '2026-10-15',
      time: '09:00',
      venue: 'Main Auditorium',
      capacity: 100
    }, userToken);
    if (createEventForbidden.status !== 403) {
      throw new Error(`Expected status 403 for unauthorized event creation, got status ${createEventForbidden.status}`);
    }
    console.log("  => Success: Server block returned status 403");

    // 6. Create Event (Admin role - should succeed)
    console.log("\n[Test 6] POST /api/events - Create Event as Admin");
    const createEvent = await makeRequest('POST', '/api/events', {
      title: 'IEDC Summit 2026',
      description: 'Annual entrepreneurship summit',
      date: '2026-10-15',
      time: '09:00',
      venue: 'Main Auditorium',
      capacity: 100
    }, adminToken);
    if (createEvent.status !== 201 || !createEvent.body.success) {
      throw new Error(`Event creation failed: ${JSON.stringify(createEvent)}`);
    }
    createdEventId = createEvent.body.data.id;
    console.log(`  => Success: Created event with ID '${createdEventId}'`);

    // 7. Get Events (Public - should work without token)
    console.log("\n[Test 7] GET /api/events - Get All Events (Public)");
    const getEvents = await makeRequest('GET', '/api/events');
    if (getEvents.status !== 200 || getEvents.body.data.length === 0) {
      throw new Error(`Get events list failed: ${JSON.stringify(getEvents)}`);
    }
    console.log(`  => Success: Retrieved ${getEvents.body.data.length} event(s)`);

    // 8. Register for Event (User role)
    console.log("\n[Test 8] POST /api/registrations - Register for Event as User");
    const bookEvent = await makeRequest('POST', '/api/registrations', {
      eventId: createdEventId
    }, userToken);
    if (bookEvent.status !== 201 || !bookEvent.body.success) {
      throw new Error(`Event booking failed: ${JSON.stringify(bookEvent)}`);
    }
    registrationId = bookEvent.body.data.id;
    console.log(`  => Success: Registered user. Booking ID: '${registrationId}'`);

    // 9. View User Registrations (User role)
    console.log("\n[Test 9] GET /api/registrations - View User Registrations (Self Scope)");
    const userRegs = await makeRequest('GET', '/api/registrations', null, userToken);
    if (userRegs.status !== 200 || userRegs.body.data.length !== 1) {
      throw new Error(`Viewing user registrations failed: ${JSON.stringify(userRegs)}`);
    }
    console.log(`  => Success: User saw exactly ${userRegs.body.data.length} registration`);

    // 10. View All Registrations (Admin role)
    console.log("\n[Test 10] GET /api/registrations - View All Registrations (Admin Scope)");
    const allRegs = await makeRequest('GET', '/api/registrations', null, adminToken);
    if (allRegs.status !== 200 || allRegs.body.data.length === 0) {
      throw new Error(`Admin viewing all registrations failed: ${JSON.stringify(allRegs)}`);
    }
    console.log(`  => Success: Admin retrieved all registrations logs (${allRegs.body.data.length})`);

    // 11. Approve Registration (Admin role)
    console.log("\n[Test 11] PUT /api/registrations/:id/status - Approve Registration as Admin");
    const approve = await makeRequest('PUT', `/api/registrations/${registrationId}/status`, {
      status: 'approved'
    }, adminToken);
    if (approve.status !== 200 || approve.body.data.status !== 'approved') {
      throw new Error(`Registration approval failed: ${JSON.stringify(approve)}`);
    }
    console.log(`  => Success: Status successfully updated to '${approve.body.data.status}'`);

    // 12. Dashboard Stats (Admin role)
    console.log("\n[Test 12] GET /api/dashboard - Get Dashboard Metrics");
    const dashboard = await makeRequest('GET', '/api/dashboard', null, adminToken);
    if (dashboard.status !== 200 || dashboard.body.data.totalEvents !== 1 || dashboard.body.data.totalUsers !== 1) {
      throw new Error(`Dashboard stats retrieve failed: ${JSON.stringify(dashboard)}`);
    }
    console.log(`  => Success: Dashboard reports: Users: ${dashboard.body.data.totalUsers}, Events: ${dashboard.body.data.totalEvents}, Bookings: ${dashboard.body.data.totalRegistrations}`);

    console.log("\n==========================================");
    console.log(" 🎉  ALL 12 API INTEGRATION TESTS PASSED!  🎉");
    console.log("==========================================\n");
    cleanupAndExit(0);
  } catch (err) {
    console.error("\n❌ INTEGRATION TEST FAILED:", err.message);
    cleanupAndExit(1);
  }
};

const cleanupAndExit = (code) => {
  console.log("Shutting down test server...");
  server.close(() => {
    process.exit(code);
  });
};

// Spin up server
process.env.NODE_ENV = 'test';
server = app.listen(PORT, () => {
  console.log(`Local test server listening on port ${PORT}...`);
  runTests();
});
