const eventService = require('../services/eventService');

class EventController {
  /**
   * Get all events
   */
  async getAll(req, res, next) {
    try {
      const events = await eventService.getEvents();
      res.status(200).json({
        success: true,
        data: events
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get single event by ID
   */
  async getById(req, res, next) {
    try {
      const { id } = req.params;
      const event = await eventService.getEventById(id);
      res.status(200).json({
        success: true,
        data: event
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Create new event
   */
  async create(req, res, next) {
    try {
      const event = await eventService.createEvent(req.body);
      res.status(201).json({
        success: true,
        message: 'Event created successfully',
        data: event
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update existing event
   */
  async update(req, res, next) {
    try {
      const { id } = req.params;
      const event = await eventService.updateEvent(id, req.body);
      res.status(200).json({
        success: true,
        message: 'Event updated successfully',
        data: event
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete event
   */
  async delete(req, res, next) {
    try {
      const { id } = req.params;
      const result = await eventService.deleteEvent(id);
      res.status(200).json({
        success: true,
        message: result.message,
        data: { id: result.id }
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new EventController();
