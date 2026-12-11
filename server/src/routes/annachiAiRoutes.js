const express = require('express');
const annachiAiController = require('../controllers/annachiAiController');
const { authenticateCustomer } = require('../middlewares/authMiddleware');

const router = express.Router();

router.use(authenticateCustomer);

router.get('/session-config', annachiAiController.getSessionConfig);
router.post('/tools/:toolName', annachiAiController.runTool);

router.get('/cart', annachiAiController.getCart);
router.post('/cart', annachiAiController.addToCart);
router.patch('/cart/:productId', annachiAiController.updateCartItem);
router.delete('/cart', annachiAiController.clearCart);

module.exports = router;
