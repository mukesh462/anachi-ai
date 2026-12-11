const jwt = require('jsonwebtoken');
const env = require('../config/env');
const customerModel = require('../models/customerModel');
const AppError = require('../utils/AppError');

async function authenticateCustomer(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return next(new AppError('Authorization token is required', 401, 'UNAUTHORIZED'));
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(new AppError('Authorization token is required', 401, 'UNAUTHORIZED'));
    }

    let payload;
    try {
      payload = jwt.verify(token, env.jwt.secret);
    } catch {
      return next(new AppError('Invalid or expired token', 401, 'INVALID_TOKEN'));
    }

    const customer = await customerModel.findById(payload.sub);
    if (!customer) {
      return next(new AppError('Customer account not found', 401, 'ACCOUNT_NOT_FOUND'));
    }

    req.customer = customer;
    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  authenticateCustomer,
};
