const { db } = require('../config/firebase');

class DashboardService {
  /**
   * Fetch aggregate metrics for admin dashboard
   */
  async getMetrics() {
    // Using select() with no arguments retrieves only document references, minimizing payload size.
    const usersQuery = await db.collection('users').select().get();
    const eventsQuery = await db.collection('events').select().get();
    const registrationsQuery = await db.collection('registrations').select().get();

    return {
      totalUsers: usersQuery.size,
      totalEvents: eventsQuery.size,
      totalRegistrations: registrationsQuery.size,
    };
  }
}

module.exports = new DashboardService();
