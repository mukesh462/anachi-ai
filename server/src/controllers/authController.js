const jwt = require('jsonwebtoken');
const env = require('../config/env');
const customerModel = require('../models/customerModel');
const otpModel = require('../models/otpModel');
const AppError = require('../utils/AppError');
const { generateOtpCode, hashOtp, verifyOtpHash } = require('../utils/otp');
const { isValidPhone, normalizeLang, normalizePhone } = require('../utils/phone');

function signCustomerToken(customer) {
  return jwt.sign(
    {
      sub: customer.id,
      phone: customer.phone,
      role: 'customer',
    },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn }
  );
}

async function issueOtp(req, res, next) {
  try {
    const phone = normalizePhone(req.body?.phone);
    if (!isValidPhone(phone)) {
      throw new AppError(
        'Please enter a valid 10-digit mobile number',
        400,
        'INVALID_PHONE'
      );
    }

    const lang = normalizeLang(req.body?.lang);
    const latestOtp = await otpModel.findLatestByPhone(phone);

    if (latestOtp && !latestOtp.isUsed) {
      const elapsedSeconds = Math.floor(
        (Date.now() - new Date(latestOtp.createdAt).getTime()) / 1000
      );
      if (elapsedSeconds < env.otp.resendCooldownSeconds) {
        const retryAfter = env.otp.resendCooldownSeconds - elapsedSeconds;
        return res.status(429).json({
          success: false,
          code: 'OTP_COOLDOWN',
          message: `Please wait ${retryAfter}s before requesting another OTP`,
          retryAfterSeconds: retryAfter,
        });
      }
    }

    const otpCode = generateOtpCode();
    const otpHash = await hashOtp(otpCode);
    const expiresAt = new Date(Date.now() + env.otp.expiryMinutes * 60 * 1000);

    await otpModel.createOtp({
      phone,
      otpHash,
      lang,
      expiresAt,
    });

    const responseData = {
      phone,
      lang,
      expiresInSeconds: env.otp.expiryMinutes * 60,
      resendCooldownSeconds: env.otp.resendCooldownSeconds,
    };

    if (env.otp.demoMode) {
      responseData.demoOtp = otpCode;
    }

    return res.status(200).json({
      success: true,
      message: 'OTP sent successfully',
      data: responseData,
    });
  } catch (error) {
    return next(error);
  }
}

async function verifyOtp(req, res, next) {
  try {
    const phone = normalizePhone(req.body?.phone);
    const otp = String(req.body?.otp || '').trim();
    const requestedLang = req.body?.lang ? normalizeLang(req.body.lang) : null;

    if (!isValidPhone(phone)) {
      throw new AppError(
        'Please enter a valid 10-digit mobile number',
        400,
        'INVALID_PHONE'
      );
    }

    if (!/^\d{4}$/.test(otp)) {
      throw new AppError('Please enter a valid 4-digit OTP', 400, 'INVALID_OTP_FORMAT');
    }

    const latestOtp = await otpModel.findLatestByPhone(phone);
    if (!latestOtp || latestOtp.isUsed) {
      throw new AppError('OTP not found or already used. Please request a new OTP.', 400, 'OTP_NOT_FOUND');
    }

    if (new Date(latestOtp.expiresAt).getTime() <= Date.now()) {
      throw new AppError('OTP has expired. Please request a new OTP.', 400, 'OTP_EXPIRED');
    }

    if (latestOtp.attempts >= env.otp.maxAttempts) {
      throw new AppError('Too many failed OTP attempts. Please request a new OTP.', 429, 'OTP_MAX_ATTEMPTS');
    }

    const isMatch = await verifyOtpHash(otp, latestOtp.otpHash);
    if (!isMatch) {
      await otpModel.incrementAttempts(latestOtp.id);
      throw new AppError('Invalid OTP', 400, 'INVALID_OTP');
    }

    await otpModel.markAsUsed(latestOtp.id);

    const preferredLang = requestedLang || normalizeLang(latestOtp.lang);
    const { customer, isNewUser } = await customerModel.upsertOnLogin({
      phone,
      preferredLang,
    });

    const token = signCustomerToken(customer);

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        customer,
        isNewUser,
      },
    });
  } catch (error) {
    return next(error);
  }
}

function getMe(req, res) {
  return res.status(200).json({
    success: true,
    data: {
      customer: req.customer,
    },
  });
}

function logout(_req, res) {
  return res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
}

module.exports = {
  sendOtp: issueOtp,
  resendOtp: issueOtp,
  verifyOtp,
  getMe,
  logout,
};
