const dashboardService = require('../services/dashboardService');

class DashboardController {
  /**
   * Retrieve aggregated system metrics (Admin only)
   */
  async get(req, res, next) {
    try {
      const metrics = await dashboardService.getMetrics();
      res.status(200).json({
        success: true,
        data: metrics
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new DashboardController();
