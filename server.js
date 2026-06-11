const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

// Ensure Firebase is initialized during startup
require('./config/firebase');

const apiRoutes = require('./routes');
const errorHandler = require('./middleware/errorMiddleware');

const app = express();

// Enable Cross-Origin Resource Sharing (CORS)
app.use(cors());

// Parse incoming JSON payloads
app.use(express.json());

// Base health check endpoint
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'IEDC Backend API is fully operational',
    timestamp: new Date(),
    uptime: process.uptime()
  });
});

// Mount consolidated API routes under /api
app.use('/api', apiRoutes);

// Catch-all middleware for non-existent routes
app.use((req, res, next) => {
  const error = new Error(`Route not found - ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
});

// Mount global error handler (must be last)
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Listen on configured port
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`Server successfully started on port ${PORT} (Environment: ${process.env.NODE_ENV || 'development'})`);
  });
}

module.exports = app;
