const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { authenticateJWT, requireRole } = require('../middleware/authMiddleware');

// GET /api/dashboard - Dashboard metrics aggregation (Admin only)
router.get('/', authenticateJWT, requireRole('admin'), dashboardController.get);

module.exports = router;
