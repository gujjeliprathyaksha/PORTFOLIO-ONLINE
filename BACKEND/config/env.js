const dotenv = require('dotenv');

dotenv.config();

const nodeEnv = process.env.NODE_ENV || 'development';

const env = {
  nodeEnv,
  port: Number.parseInt(process.env.PORT || '5000', 10),
  mongoUri: process.env.MONGODB_URI,
  corsOrigins: (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET,
  jwtAccessExpires: process.env.JWT_ACCESS_EXPIRES || '15m',
  refreshTokenDays: Number.parseInt(process.env.REFRESH_TOKEN_DAYS || '7', 10),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:3000',
  smtpHost: process.env.SMTP_HOST,
  smtpPort: Number.parseInt(process.env.SMTP_PORT || '587', 10),
  smtpUser: process.env.SMTP_USER,
  smtpPass: process.env.SMTP_PASS,
  mailFrom: process.env.MAIL_FROM,
  adminNotifyEmail: process.env.ADMIN_NOTIFY_EMAIL,
  seedAdminName: process.env.SEED_ADMIN_NAME,
  seedAdminEmail: process.env.SEED_ADMIN_EMAIL,
  seedAdminPassword: process.env.SEED_ADMIN_PASSWORD,
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME,
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY,
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET,
  cloudinaryAuthTokenKey: process.env.CLOUDINARY_AUTH_TOKEN_KEY,
  githubToken: process.env.GITHUB_TOKEN,
  geminiApiKey: process.env.GEMINI_API_KEY,
  geminiModel: process.env.GEMINI_MODEL,
  enableSwagger: process.env.ENABLE_SWAGGER === undefined
    ? nodeEnv !== 'production'
    : process.env.ENABLE_SWAGGER.toLowerCase() === 'true',
};

function validateEnv() {
  if (env.nodeEnv === 'test') {
    return;
  }

  const missing = [];
  if (!env.mongoUri) missing.push('MONGODB_URI');
  if (!env.jwtAccessSecret) missing.push('JWT_ACCESS_SECRET');
  if (env.nodeEnv === 'production' && env.corsOrigins.length === 0) {
    missing.push('CORS_ORIGINS');
  }

  if (env.corsOrigins.includes('*')) {
    missing.push('CORS_ORIGINS must not contain a wildcard');
  }
  for (const origin of env.corsOrigins) {
    try {
      const parsed = new URL(origin);
      if (!['http:', 'https:'].includes(parsed.protocol)
        || parsed.origin !== origin
        || parsed.username
        || parsed.password) {
        missing.push(`CORS_ORIGINS contains an invalid origin: ${origin}`);
      }
    } catch (_error) {
      missing.push(`CORS_ORIGINS contains an invalid origin: ${origin}`);
    }
  }

  if (missing.length > 0) {
    console.error(`Invalid or missing environment configuration: ${missing.join('; ')}`);
    process.exit(1);
  }
}

validateEnv();

module.exports = Object.freeze(env);
