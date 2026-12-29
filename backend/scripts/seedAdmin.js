const { env } = require('../src/config/env');
const { connectDB, disconnectDB } = require('../src/config/db');
const User = require('../src/models/User');

const seedAdmin = async () => {
  try {
    const missing = [];
    if (!env.mongoUri) missing.push('MONGODB_URI');
    if (!env.adminName) missing.push('ADMIN_NAME');
    if (!env.adminEmail) missing.push('ADMIN_EMAIL');
    if (!env.adminPassword) missing.push('ADMIN_PASSWORD');

    if (missing.length > 0) {
      throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
    }

    if (env.adminPassword.length < 8) {
      throw new Error('ADMIN_PASSWORD must be at least 8 characters long');
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const normalizedEmail = env.adminEmail.trim().toLowerCase();
    if (!emailRegex.test(normalizedEmail)) {
      throw new Error('ADMIN_EMAIL must be a valid email address');
    }

    await connectDB(env.mongoUri);
    await User.init();

    const existingAdminByEmail = await User.findOne({ email: normalizedEmail });
    if (existingAdminByEmail) {
      if (existingAdminByEmail.role === 'admin') {
        console.log(`Admin account already exists for ${normalizedEmail}. Skipping creation.`);
      } else {
        throw new Error(
          `A non-admin user already exists with email ${normalizedEmail}. Refusing to overwrite role.`
        );
      }
      return;
    }

    const existingAnyAdmin = await User.findOne({ role: 'admin' });
    if (existingAnyAdmin) {
      console.log(
        `An admin account already exists (${existingAnyAdmin.email}). Skipping duplicate admin creation.`
      );
      return;
    }

    const admin = await User.create({
      name: env.adminName.trim(),
      email: normalizedEmail,
      password: env.adminPassword,
      role: 'admin',
    });

    console.log(`Admin account created successfully: ${admin.email}`);
  } finally {
    await disconnectDB();
  }
};

seedAdmin()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Admin seed failed:', err.message);
    process.exit(1);
  });
