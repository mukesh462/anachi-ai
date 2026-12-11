const express = require('express');
const orderController = require('../controllers/orderController');
const { authenticateCustomer } = require('../middlewares/authMiddleware');

const router = express.Router();

router.use(authenticateCustomer);

router.get('/', orderController.listOrders);
router.get('/:id', orderController.getOrder);
router.post('/', orderController.createOrder);

module.exports = router;
