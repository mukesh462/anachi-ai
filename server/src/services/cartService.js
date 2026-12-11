const { prisma } = require('../config/db');
const productModel = require('../models/productModel');
const AppError = require('../utils/AppError');

function formatCart(rows) {
  const items = rows.map((row) => {
    const product = productModel.formatProduct(row.product);
    const unitPrice = product ? product.price : 0;
    return {
      id: row.id,
      productId: row.productId,
      quantity: row.quantity,
      lineTotal: Number((unitPrice * row.quantity).toFixed(2)),
      product,
    };
  });

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const itemTotal = Number(
    items.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2)
  );

  return {
    items,
    itemCount,
    itemTotal,
  };
}

async function getCart(customerId) {
  const rows = await prisma.cartItem.findMany({
    where: { customerId: Number(customerId) },
    include: {
      product: {
        include: { categoryRef: true },
      },
    },
    orderBy: { createdAt: 'asc' },
  });
  return formatCart(rows);
}

async function addToCart(customerId, productId, quantity = 1) {
  const numericCustomerId = Number(customerId);
  const numericProductId = Number(productId);
  const safeQty = Math.max(1, Number.parseInt(quantity, 10) || 1);

  if (!Number.isFinite(numericProductId) || numericProductId <= 0) {
    throw new AppError('Valid productId is required.', 400, 'INVALID_PRODUCT_ID');
  }

  const product = await prisma.product.findUnique({
    where: { id: numericProductId },
  });

  if (!product) {
    throw new AppError('Product not found.', 404, 'PRODUCT_NOT_FOUND');
  }
  if (!product.inStock) {
    throw new AppError('Product is currently out of stock.', 400, 'OUT_OF_STOCK');
  }

  await prisma.cartItem.upsert({
    where: {
      customerId_productId: {
        customerId: numericCustomerId,
        productId: numericProductId,
      },
    },
    update: {
      quantity: { increment: safeQty },
    },
    create: {
      customerId: numericCustomerId,
      productId: numericProductId,
      quantity: safeQty,
    },
  });

  return getCart(numericCustomerId);
}

async function updateCartItem(customerId, productId, quantity) {
  const numericCustomerId = Number(customerId);
  const numericProductId = Number(productId);
  const safeQty = Number.parseInt(quantity, 10);

  if (!Number.isFinite(numericProductId) || numericProductId <= 0) {
    throw new AppError('Valid productId is required.', 400, 'INVALID_PRODUCT_ID');
  }

  if (Number.isNaN(safeQty) || safeQty <= 0) {
    await prisma.cartItem.deleteMany({
      where: {
        customerId: numericCustomerId,
        productId: numericProductId,
      },
    });
    return getCart(numericCustomerId);
  }

  await prisma.cartItem.upsert({
    where: {
      customerId_productId: {
        customerId: numericCustomerId,
        productId: numericProductId,
      },
    },
    update: { quantity: safeQty },
    create: {
      customerId: numericCustomerId,
      productId: numericProductId,
      quantity: safeQty,
    },
  });

  return getCart(numericCustomerId);
}

async function clearCart(customerId) {
  await prisma.cartItem.deleteMany({
    where: { customerId: Number(customerId) },
  });
  return { items: [], itemCount: 0, itemTotal: 0 };
}

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  clearCart,
};
