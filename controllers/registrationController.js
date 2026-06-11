const registrationService = require('../services/registrationService');

class RegistrationController {
  /**
   * Register authenticated user for an event
   */
  async create(req, res, next) {
    try {
      const { eventId } = req.body;
      const userId = req.user.id; // Populated by authenticateJWT middleware

      const registration = await registrationService.registerForEvent({ userId, eventId });
      res.status(201).json({
        success: true,
        message: 'Event registration application submitted successfully',
        data: registration
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get registration list.
   * Standard users can only retrieve their own registrations.
   * Admins can query all registrations and filter by user/event.
   */
  async get(req, res, next) {
    try {
      const filter = {};

      if (req.user.role === 'admin') {
        if (req.query.userId) {
          filter.userId = req.query.userId;
        }
        if (req.query.eventId) {
          filter.eventId = req.query.eventId;
        }
      } else {
        // Enforce user scope
        filter.userId = req.user.id;
      }

      const registrations = await registrationService.getRegistrations(filter);
      res.status(200).json({
        success: true,
        data: registrations
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Approve or reject registration (Admin only)
   */
  async updateStatus(req, res, next) {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const registration = await registrationService.updateRegistrationStatus(id, status);
      res.status(200).json({
        success: true,
        message: `Registration status successfully updated to '${status}'`,
        data: registration
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new RegistrationController();
