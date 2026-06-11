const express = require('express');
const router = express.Router();
const eventController = require('../controllers/eventController');
const { authenticateJWT, requireRole } = require('../middleware/authMiddleware');
const { eventValidation } = require('../middleware/validationMiddleware');

// GET /api/events - View all events (Public)
router.get('/', eventController.getAll);

// GET /api/events/:id - View event details (Public)
router.get('/:id', eventController.getById);

// POST /api/events - Create new event (Admin only)
router.post('/', authenticateJWT, requireRole('admin'), eventValidation, eventController.create);

// PUT /api/events/:id - Edit event details (Admin only)
router.put('/:id', authenticateJWT, requireRole('admin'), eventValidation, eventController.update);

// DELETE /api/events/:id - Delete event (Admin only)
router.delete('/:id', authenticateJWT, requireRole('admin'), eventController.delete);

module.exports = router;
