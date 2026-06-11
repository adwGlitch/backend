const { db } = require('../config/firebase');
const Event = require('../models/eventModel');

class EventService {
  /**
   * Get all events
   */
  async getEvents() {
    const snapshot = await db.collection('events').orderBy('date', 'asc').get();
    const events = [];
    snapshot.forEach(doc => {
      const event = Event.fromFirestore(doc);
      if (event) events.push(event);
    });
    return events;
  }

  /**
   * Get event by ID
   */
  async getEventById(id) {
    const doc = await db.collection('events').doc(id).get();
    if (!doc.exists) {
      const err = new Error('Event not found');
      err.statusCode = 404;
      throw err;
    }
    return Event.fromFirestore(doc);
  }

  /**
   * Create an event
   */
  async createEvent(eventData) {
    const eventRef = db.collection('events').doc();
    const event = new Event({
      id: eventRef.id,
      ...eventData,
      registeredCount: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await eventRef.set(Event.toFirestore(event));
    return event;
  }

  /**
   * Update an event
   */
  async updateEvent(id, eventData) {
    const eventRef = db.collection('events').doc(id);
    const doc = await eventRef.get();
    if (!doc.exists) {
      const err = new Error('Event not found');
      err.statusCode = 404;
      throw err;
    }

    const currentEvent = Event.fromFirestore(doc);
    const updatedEvent = new Event({
      ...currentEvent,
      ...eventData,
      id: currentEvent.id,
      createdAt: currentEvent.createdAt,
      updatedAt: new Date(),
    });

    await eventRef.set(Event.toFirestore(updatedEvent));
    return updatedEvent;
  }

  /**
   * Delete an event
   */
  async deleteEvent(id) {
    const eventRef = db.collection('events').doc(id);
    const doc = await eventRef.get();
    if (!doc.exists) {
      const err = new Error('Event not found');
      err.statusCode = 404;
      throw err;
    }

    await eventRef.delete();

    // Cascading delete: delete registrations corresponding to this event
    const registrationsSnapshot = await db.collection('registrations').where('eventId', '==', id).get();
    if (!registrationsSnapshot.empty) {
      const batch = db.batch();
      registrationsSnapshot.forEach(doc => {
        batch.delete(doc.ref);
      });
      await batch.commit();
    }

    return { id, message: 'Event and associated registrations deleted' };
  }
}

module.exports = new EventService();
