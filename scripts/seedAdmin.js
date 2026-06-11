const { db } = require('../config/firebase');
const bcrypt = require('bcryptjs');
const Admin = require('../models/adminModel');
const dotenv = require('dotenv');

// Load environment configurations
dotenv.config();

const seedAdmin = async () => {
  console.log("Initializing database admin seeder...");

  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@iedc.org').toLowerCase().trim();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@123';
  const adminName = process.env.SEED_ADMIN_NAME || 'IEDC Head Admin';

  try {
    // Avoid creating duplicate administrator accounts
    const query = await db.collection('admins').where('email', '==', adminEmail).limit(1).get();
    if (!query.empty) {
      console.log(`[Seed Log] Admin with email '${adminEmail}' already exists. Seeding skipped.`);
      process.exit(0);
    }

    // Hash the administrator's password
    const hashedPassword = await bcrypt.hash(adminPassword, 10);

    const adminRef = db.collection('admins').doc();
    const admin = new Admin({
      id: adminRef.id,
      name: adminName,
      email: adminEmail,
      password: hashedPassword,
      role: 'admin'
    });

    // Write record to Firestore
    await adminRef.set(Admin.toFirestore(admin));

    console.log("==========================================");
    console.log("   ADMINISTRATOR ACCOUNT SEEDED SUCCESS   ");
    console.log("==========================================");
    console.log(`Name:     ${adminName}`);
    console.log(`Email:    ${adminEmail}`);
    console.log(`Password: ${adminPassword}`);
    console.log("==========================================");
    console.log("Keep this password secure and change it after first login.");
    
    process.exit(0);
  } catch (error) {
    console.error("CRITICAL: Failed to seed admin account:", error.message);
    process.exit(1);
  }
};

seedAdmin();
