const addressModel = require('../models/addressModel');
const orderModel = require('../models/orderModel');
const cartService = require('./cartService');
const AppError = require('../utils/AppError');

function formatAddressString(address) {
  return [
    address.buildingName,
    address.completeAddress,
    address.landmark,
    address.areaTitle,
  ]
    .filter(Boolean)
    .join(', ');
}

async function placeOrderFromCart(customerId, customer, { addressId } = {}) {
  const cart = await cartService.getCart(customerId);
  if (!cart.items || cart.items.length === 0) {
    throw new AppError('Cart is empty. Add products before placing order.', 400, 'EMPTY_CART');
  }

  let selectedAddress = null;
  if (addressId) {
    selectedAddress = await addressModel.findByIdForCustomer(addressId, customerId);
  }

  if (!selectedAddress) {
    const allAddresses = await addressModel.listByCustomerId(customerId);
    selectedAddress = allAddresses.find((a) => a.isDefault) || allAddresses[0] || null;
  }

  if (!selectedAddress) {
    throw new AppError(
      'Delivery address is required before placing order.',
      400,
      'ADDRESS_REQUIRED'
    );
  }

  const order = await orderModel.createOrder(customerId, {
    items: cart.items.map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
    })),
    receiverName: selectedAddress.receiverName || customer?.name || 'Customer',
    receiverPhone: selectedAddress.receiverPhone || customer?.phone || '',
    deliveryAddress: formatAddressString(selectedAddress),
    promoDiscount: 0,
  });

  await cartService.clearCart(customerId);

  return {
    order,
    deliveryAddress: selectedAddress,
  };
}

module.exports = {
  placeOrderFromCart,
};
