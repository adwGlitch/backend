const { db } = require('../config/firebase');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/userModel');
const Admin = require('../models/adminModel');

const JWT_SECRET = process.env.JWT_SECRET || 'iedc_fallback_secret_key';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

class AuthService {
  /**
   * Helper to generate JWT token
   */
  generateToken(payload) {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
  }

  /**
   * Register a new user
   */
  async registerUser({ name, email, password }) {
    const sanitizedEmail = email.toLowerCase().trim();
    
    // Check if user already exists in 'users' collection
    const userSnapshot = await db.collection('users').where('email', '==', sanitizedEmail).get();
    if (!userSnapshot.empty) {
      const err = new Error('Email is already registered');
      err.statusCode = 400;
      throw err;
    }

    // Check if email exists in 'admins' collection
    const adminSnapshot = await db.collection('admins').where('email', '==', sanitizedEmail).get();
    if (!adminSnapshot.empty) {
      const err = new Error('Email is already registered as administrator');
      err.statusCode = 400;
      throw err;
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Save to Firestore
    const userRef = db.collection('users').doc();
    const newUser = new User({
      id: userRef.id,
      name,
      email: sanitizedEmail,
      password: hashedPassword,
    });

    await userRef.set(User.toFirestore(newUser));

    // Generate token
    const token = this.generateToken({
      id: userRef.id,
      name: newUser.name,
      email: newUser.email,
      role: 'user',
    });

    return {
      token,
      user: {
        id: userRef.id,
        name: newUser.name,
        email: newUser.email,
        role: 'user',
      }
    };
  }

  /**
   * Login user or admin
   */
  async login({ email, password }) {
    const sanitizedEmail = email.toLowerCase().trim();

    // 1. Check if they are an admin
    const adminQuery = await db.collection('admins').where('email', '==', sanitizedEmail).limit(1).get();
    if (!adminQuery.empty) {
      const adminDoc = adminQuery.docs[0];
      const admin = Admin.fromFirestore(adminDoc);
      
      const isMatch = await bcrypt.compare(password, admin.password);
      if (!isMatch) {
        const err = new Error('Invalid email or password');
        err.statusCode = 401;
        throw err;
      }

      const token = this.generateToken({
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: 'admin',
      });

      return {
        token,
        user: {
          id: admin.id,
          name: admin.name,
          email: admin.email,
          role: 'admin',
        }
      };
    }

    // 2. Check if they are a standard user
    const userQuery = await db.collection('users').where('email', '==', sanitizedEmail).limit(1).get();
    if (!userQuery.empty) {
      const userDoc = userQuery.docs[0];
      const user = User.fromFirestore(userDoc);

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        const err = new Error('Invalid email or password');
        err.statusCode = 401;
        throw err;
      }

      const token = this.generateToken({
        id: user.id,
        name: user.name,
        email: user.email,
        role: 'user',
      });

      return {
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: 'user',
        }
      };
    }

    const err = new Error('Invalid email or password');
    err.statusCode = 401;
    throw err;
  }
}

module.exports = new AuthService();
