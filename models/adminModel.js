class Admin {
  constructor({ id, name, email, password, role, createdAt }) {
    this.id = id;
    this.name = name;
    this.email = email;
    this.password = password; // hashed password
    this.role = role || 'admin';
    this.createdAt = createdAt || new Date();
  }

  /**
   * Format model data for writing to Firestore
   */
  static toFirestore(admin) {
    return {
      name: admin.name,
      email: admin.email.toLowerCase(),
      password: admin.password,
      role: admin.role,
      createdAt: admin.createdAt instanceof Date ? admin.createdAt : new Date(admin.createdAt),
    };
  }

  /**
   * Map Firestore document to Admin model instance
   */
  static fromFirestore(doc) {
    if (!doc.exists) return null;
    const data = doc.data();
    return new Admin({
      id: doc.id,
      name: data.name,
      email: data.email,
      password: data.password,
      role: data.role || 'admin',
      createdAt: data.createdAt ? (typeof data.createdAt.toDate === 'function' ? data.createdAt.toDate() : new Date(data.createdAt)) : null,
    });
  }
}

module.exports = Admin;
