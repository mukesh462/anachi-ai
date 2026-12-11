const express = require('express');
const customerController = require('../controllers/customerController');
const { authenticateCustomer } = require('../middlewares/authMiddleware');

const router = express.Router();

router.use(authenticateCustomer);

router.get('/me', customerController.getProfile);
router.put('/me', customerController.updateProfile);
router.patch('/me/language', customerController.updateLanguage);
router.delete('/me', customerController.deleteAccount);

router.get('/me/addresses', customerController.listAddresses);
router.post('/me/addresses', customerController.createAddress);
router.put('/me/addresses/:id', customerController.updateAddress);
router.patch('/me/addresses/:id/default', customerController.setDefaultAddress);
router.delete('/me/addresses/:id', customerController.deleteAddress);

module.exports = router;
