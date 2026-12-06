const mongoose = require('mongoose');
const Admin = require('../models/Admin');
const env = require('../config/env');
const { hashPassword, isPasswordValid } = require('../utils/password');
const activityService = require('../services/activityService');

async function seedAdmin(credentials = {}) {
  const name = credentials.name || env.seedAdminName;
  const email = credentials.email || env.seedAdminEmail;
  const password = credentials.password || env.seedAdminPassword;

  if (!name || !email || !password) {
    throw new Error('SEED_ADMIN_NAME, SEED_ADMIN_EMAIL, and SEED_ADMIN_PASSWORD are required');
  }
  if (!isPasswordValid(password)) {
    throw new Error('SEED_ADMIN_PASSWORD must be at least 10 characters and contain a letter and a number');
  }

  if (await Admin.exists({})) {
    return false;
  }

  const admin = await Admin.create({
    name,
    email,
    passwordHash: await hashPassword(password),
    role: 'superadmin',
    mustChangePassword: true,
  });

  await activityService.log({
    action: 'admin_created',
    entityType: 'admin',
    entityId: admin._id,
    meta: { role: admin.role, source: 'seed' },
  });

  return true;
}

async function main() {
  await mongoose.connect(env.mongoUri);
  const created = await seedAdmin();
  console.info(created ? 'First superadmin created' : 'An admin already exists; no account created');
}

if (require.main === module) {
  main()
    .catch((error) => {
      const isSeedConfigurationError = error.message.startsWith('SEED_ADMIN_');
      console.error(
        'Admin seed failed:',
        isSeedConfigurationError ? error.message : error.name,
      );
      process.exitCode = 1;
    })
    .finally(async () => {
      if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
      }
    });
}

module.exports = { seedAdmin };
