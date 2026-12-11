const express = require('express');
const authController = require('../controllers/authController');
const { authenticateCustomer } = require('../middlewares/authMiddleware');

const router = express.Router();

router.post('/send-otp', authController.sendOtp);
router.post('/resend-otp', authController.resendOtp);
router.post('/verify-otp', authController.verifyOtp);
router.get('/me', authenticateCustomer, authController.getMe);
router.post('/logout', authenticateCustomer, authController.logout);

module.exports = router;
