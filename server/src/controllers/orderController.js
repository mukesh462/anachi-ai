const orderModel = require('../models/orderModel');

async function listOrders(req, res, next) {
  try {
    const orders = await orderModel.listOrdersByCustomer(req.customer.id);
    return res.status(200).json({
      success: true,
      data: { orders },
    });
  } catch (err) {
    return next(err);
  }
}

async function getOrder(req, res, next) {
  try {
    const order = await orderModel.getOrderById(
      req.customer.id,
      req.params.id
    );
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }
    return res.status(200).json({
      success: true,
      data: { order },
    });
  } catch (err) {
    return next(err);
  }
}

async function createOrder(req, res, next) {
  try {
    const {
      items,
      receiverName,
      receiverPhone,
      deliveryAddress,
      promoDiscount,
    } = req.body || {};

    if (!deliveryAddress || !String(deliveryAddress).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Delivery address is required.',
      });
    }

    const order = await orderModel.createOrder(req.customer.id, {
      items,
      receiverName: receiverName || req.customer.name || 'User',
      receiverPhone: receiverPhone || req.customer.phone || '',
      deliveryAddress,
      promoDiscount,
    });

    return res.status(201).json({
      success: true,
      data: { order },
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({
        success: false,
        message: err.message,
      });
    }
    return next(err);
  }
}

module.exports = {
  listOrders,
  getOrder,
  createOrder,
};
