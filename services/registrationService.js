const { db } = require('../config/firebase');
const Registration = require('../models/registrationModel');
const Event = require('../models/eventModel');
const User = require('../models/userModel');

class RegistrationService {
  /**
   * Register a user for an event using a transaction
   */
  async registerForEvent({ userId, eventId }) {
    const eventRef = db.collection('events').doc(eventId);
    const userRef = db.collection('users').doc(userId);
    const registrationRef = db.collection('registrations').doc();

    const result = await db.runTransaction(async (transaction) => {
      // 1. Fetch user data to populate registration document details
      const userDoc = await transaction.get(userRef);
      if (!userDoc.exists) {
        const err = new Error('User not found');
        err.statusCode = 404;
        throw err;
      }
      const user = User.fromFirestore(userDoc);

      // 2. Fetch event data
      const eventDoc = await transaction.get(eventRef);
      if (!eventDoc.exists) {
        const err = new Error('Event not found');
        err.statusCode = 404;
        throw err;
      }
      const event = Event.fromFirestore(eventDoc);

      // 3. Check for existing registration
      const query = db.collection('registrations')
        .where('userId', '==', userId)
        .where('eventId', '==', eventId);
      const existingQuerySnapshot = await transaction.get(query);
      if (!existingQuerySnapshot.empty) {
        const err = new Error('You have already registered for this event');
        err.statusCode = 400;
        throw err;
      }

      // 4. Validate capacity if applicable
      if (event.capacity > 0 && event.registeredCount >= event.capacity) {
        const err = new Error('This event is fully booked');
        err.statusCode = 400;
        throw err;
      }

      // 5. Build and save registration record
      const registration = new Registration({
        id: registrationRef.id,
        eventId,
        userId,
        userName: user.name,
        userEmail: user.email,
        eventTitle: event.title,
        status: 'pending',
        registeredAt: new Date(),
      });

      transaction.set(registrationRef, Registration.toFirestore(registration));

      // 6. Increment registration count in event
      transaction.update(eventRef, {
        registeredCount: event.registeredCount + 1,
        updatedAt: new Date(),
      });

      return registration;
    });

    return result;
  }

  /**
   * Get all registrations or filter by user
   */
  async getRegistrations(filter = {}) {
    let query = db.collection('registrations');

    if (filter.userId) {
      query = query.where('userId', '==', filter.userId);
    }
    if (filter.eventId) {
      query = query.where('eventId', '==', filter.eventId);
    }

    const snapshot = await query.orderBy('registeredAt', 'desc').get();
    const registrations = [];
    snapshot.forEach(doc => {
      const reg = Registration.fromFirestore(doc);
      if (reg) registrations.push(reg);
    });
    return registrations;
  }

  /**
   * Approve or reject registration status
   */
  async updateRegistrationStatus(registrationId, status) {
    const validStatuses = ['approved', 'rejected', 'pending'];
    if (!validStatuses.includes(status)) {
      const err = new Error(`Invalid status. Allowed values: ${validStatuses.join(', ')}`);
      err.statusCode = 400;
      throw err;
    }

    const regRef = db.collection('registrations').doc(registrationId);

    const result = await db.runTransaction(async (transaction) => {
      const regDoc = await transaction.get(regRef);
      if (!regDoc.exists) {
        const err = new Error('Registration not found');
        err.statusCode = 404;
        throw err;
      }

      const reg = Registration.fromFirestore(regDoc);
      const oldStatus = reg.status;

      // Update status
      transaction.update(regRef, { status });
      reg.status = status;

      // If status transitions to 'rejected' from a non-rejected status, reduce event registry count.
      // If status transitions back to 'approved'/'pending' from 'rejected', increase event registry count.
      if (oldStatus !== 'rejected' && status === 'rejected') {
        const eventRef = db.collection('events').doc(reg.eventId);
        const eventDoc = await transaction.get(eventRef);
        if (eventDoc.exists) {
          const event = Event.fromFirestore(eventDoc);
          const newCount = Math.max(0, event.registeredCount - 1);
          transaction.update(eventRef, { registeredCount: newCount });
        }
      } else if (oldStatus === 'rejected' && status !== 'rejected') {
        const eventRef = db.collection('events').doc(reg.eventId);
        const eventDoc = await transaction.get(eventRef);
        if (eventDoc.exists) {
          const event = Event.fromFirestore(eventDoc);
          transaction.update(eventRef, { registeredCount: event.registeredCount + 1 });
        }
      }

      return reg;
    });

    return result;
  }
}

module.exports = new RegistrationService();
