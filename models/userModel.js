class User {
  constructor({ id, name, email, password, createdAt }) {
    this.id = id;
    this.name = name;
    this.email = email;
    this.password = password; // hashed password
    this.createdAt = createdAt || new Date();
  }

  /**
   * Format model data for writing to Firestore
   */
  static toFirestore(user) {
    return {
      name: user.name,
      email: user.email.toLowerCase(),
      password: user.password,
      createdAt: user.createdAt instanceof Date ? user.createdAt : new Date(user.createdAt),
    };
  }

  /**
   * Map Firestore document to User model instance
   */
  static fromFirestore(doc) {
    if (!doc.exists) return null;
    const data = doc.data();
    return new User({
      id: doc.id,
      name: data.name,
      email: data.email,
      password: data.password,
      createdAt: data.createdAt ? (typeof data.createdAt.toDate === 'function' ? data.createdAt.toDate() : new Date(data.createdAt)) : null,
    });
  }
}

module.exports = User;
