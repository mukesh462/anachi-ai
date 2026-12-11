const express = require('express');
const { pingDatabase } = require('../config/db');
const authRoutes = require('./authRoutes');
const catalogRoutes = require('./catalogRoutes');
const customerRoutes = require('./customerRoutes');
const orderRoutes = require('./orderRoutes');
const annachiAiRoutes = require('./annachiAiRoutes');

const router = express.Router();

router.get('/health', async (_req, res) => {
  try {
    await pingDatabase();
    return res.status(200).json({
      success: true,
      status: 'ok',
      database: 'connected',
    });
  } catch (error) {
    return res.status(503).json({
      success: false,
      status: 'degraded',
      database: 'disconnected',
      message: error.message,
    });
  }
});

router.use('/auth', authRoutes);
router.use('/customers', customerRoutes);
router.use('/orders', orderRoutes);
router.use('/ai', annachiAiRoutes);
router.use('/', catalogRoutes);

module.exports = router;
