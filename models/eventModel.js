class Event {
  constructor({ id, title, description, date, time, venue, capacity, registeredCount, createdAt, updatedAt }) {
    this.id = id;
    this.title = title;
    this.description = description;
    this.date = date; // e.g., "2026-06-20"
    this.time = time; // e.g., "14:00"
    this.venue = venue;
    this.capacity = capacity === undefined ? 0 : Number(capacity); // 0 means unlimited
    this.registeredCount = registeredCount === undefined ? 0 : Number(registeredCount);
    this.createdAt = createdAt || new Date();
    this.updatedAt = updatedAt || new Date();
  }

  /**
   * Format model data for writing to Firestore
   */
  static toFirestore(event) {
    return {
      title: event.title,
      description: event.description,
      date: event.date,
      time: event.time,
      venue: event.venue,
      capacity: Number(event.capacity),
      registeredCount: Number(event.registeredCount),
      createdAt: event.createdAt instanceof Date ? event.createdAt : new Date(event.createdAt),
      updatedAt: event.updatedAt instanceof Date ? event.updatedAt : new Date(event.updatedAt),
    };
  }

  /**
   * Map Firestore document to Event model instance
   */
  static fromFirestore(doc) {
    if (!doc.exists) return null;
    const data = doc.data();
    return new Event({
      id: doc.id,
      title: data.title,
      description: data.description,
      date: data.date,
      time: data.time,
      venue: data.venue,
      capacity: data.capacity,
      registeredCount: data.registeredCount,
      createdAt: data.createdAt ? (typeof data.createdAt.toDate === 'function' ? data.createdAt.toDate() : new Date(data.createdAt)) : null,
      updatedAt: data.updatedAt ? (typeof data.updatedAt.toDate === 'function' ? data.updatedAt.toDate() : new Date(data.updatedAt)) : null,
    });
  }
}

module.exports = Event;
