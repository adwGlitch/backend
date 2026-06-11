class Registration {
  constructor({ id, eventId, userId, userName, userEmail, eventTitle, status, registeredAt }) {
    this.id = id;
    this.eventId = eventId;
    this.userId = userId;
    this.userName = userName;
    this.userEmail = userEmail;
    this.eventTitle = eventTitle;
    this.status = status || 'pending'; // 'pending', 'approved', 'rejected'
    this.registeredAt = registeredAt || new Date();
  }

  /**
   * Format model data for writing to Firestore
   */
  static toFirestore(reg) {
    return {
      eventId: reg.eventId,
      userId: reg.userId,
      userName: reg.userName,
      userEmail: reg.userEmail.toLowerCase(),
      eventTitle: reg.eventTitle,
      status: reg.status,
      registeredAt: reg.registeredAt instanceof Date ? reg.registeredAt : new Date(reg.registeredAt),
    };
  }

  /**
   * Map Firestore document to Registration model instance
   */
  static fromFirestore(doc) {
    if (!doc.exists) return null;
    const data = doc.data();
    return new Registration({
      id: doc.id,
      eventId: data.eventId,
      userId: data.userId,
      userName: data.userName,
      userEmail: data.userEmail,
      eventTitle: data.eventTitle,
      status: data.status || 'pending',
      registeredAt: data.registeredAt ? (typeof data.registeredAt.toDate === 'function' ? data.registeredAt.toDate() : new Date(data.registeredAt)) : null,
    });
  }
}

module.exports = Registration;
