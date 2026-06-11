const express = require('express');
const router = express.Router();
const registrationController = require('../controllers/registrationController');
const { authenticateJWT, requireRole } = require('../middleware/authMiddleware');
const { registrationValidation, statusValidation } = require('../middleware/validationMiddleware');

// POST /api/registrations - Register for an event (User only)
router.post('/', authenticateJWT, requireRole('user'), registrationValidation, registrationController.create);

// GET /api/registrations - View registrations (Admins see all; Users see only their own)
router.get('/', authenticateJWT, registrationController.get);

// PUT /api/registrations/:id/status - Approve or reject a registration (Admin only)
router.put('/:id/status', authenticateJWT, requireRole('admin'), statusValidation, registrationController.updateStatus);

module.exports = router;
