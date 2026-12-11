const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const env = require('../config/env');

const OTP_SALT_ROUNDS = 8;

function generateOtpCode() {
  if (env.otp.demoMode) {
    return env.otp.demoCode;
  }
  return String(crypto.randomInt(1000, 10000));
}

async function hashOtp(code) {
  return bcrypt.hash(String(code), OTP_SALT_ROUNDS);
}

async function verifyOtpHash(code, hash) {
  return bcrypt.compare(String(code), hash);
}

module.exports = {
  generateOtpCode,
  hashOtp,
  verifyOtpHash,
};
