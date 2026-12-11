const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function toInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
}

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: toInt(process.env.PORT, 5000),
  databaseUrl: process.env.DATABASE_URL || 'mysql://root:@127.0.0.1:3306/anachi-ai',
  jwt: {
    secret: process.env.JWT_SECRET || 'anachi-ai-dev-secret',
    expiresIn: process.env.JWT_EXPIRES_IN || '30d',
  },
  otp: {
    expiryMinutes: toInt(process.env.OTP_EXPIRY_MINUTES, 5),
    resendCooldownSeconds: toInt(process.env.OTP_RESEND_COOLDOWN_SECONDS, 30),
    maxAttempts: toInt(process.env.OTP_MAX_ATTEMPTS, 5),
    demoMode: process.env.OTP_DEMO_MODE === 'true',
    demoCode: process.env.OTP_DEMO_CODE || '1234',
  },
};

module.exports = env;
