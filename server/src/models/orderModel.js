const { prisma } = require('../config/db');

function formatOrder(row) {
  if (!row) return null;
  return {
    id: row.id,
    orderNumber: row.orderNumber,
    customerId: row.customerId,
    status: row.status,
    itemTotal: Number(row.itemTotal),
    mrpTotal: Number(row.mrpTotal),
    handlingFee: Number(row.handlingFee),
    promoDiscount: Number(row.promoDiscount),
    totalAmount: Number(row.totalAmount),
    receiverName: row.receiverName,
    receiverPhone: row.receiverPhone,
    deliveryAddress: row.deliveryAddress,
    arrivedIn: row.arrivedIn,
    createdAt: row.createdAt,
    items: Array.isArray(row.items)
      ? row.items.map((item) => ({
          id: item.id,
          productId: item.productId,
          productName: item.productName,
          unit: item.unit,
          category: item.category,
          quantity: item.quantity,
          price: Number(item.price),
          mrp: Number(item.mrp),
          imageUrl: item.imageUrl,
        }))
      : [],
  };
}

async function listOrdersByCustomer(customerId) {
  const rows = await prisma.order.findMany({
    where: { customerId: Number(customerId) },
    include: { items: true },
    orderBy: { createdAt: 'desc' },
  });
  return rows.map(formatOrder);
}

async function getOrderById(customerId, orderId) {
  const row = await prisma.order.findFirst({
    where: {
      id: Number(orderId),
      customerId: Number(customerId),
    },
    include: { items: true },
  });
  return formatOrder(row);
}

async function createOrder(
  customerId,
  { items, receiverName, receiverPhone, deliveryAddress, promoDiscount = 0 }
) {
  const cleanItems = Array.isArray(items)
    ? items
        .map((i) => ({
          productId: Number(i.productId),
          quantity: Math.max(1, Number(i.quantity) || 1),
        }))
        .filter((i) => Number.isFinite(i.productId) && i.productId > 0)
    : [];

  if (cleanItems.length === 0) {
    const err = new Error('Order must contain at least one valid product.');
    err.statusCode = 400;
    throw err;
  }

  const productIds = cleanItems.map((i) => i.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
  });
  const productMap = new Map(products.map((p) => [p.id, p]));

  let itemTotal = 0;
  let mrpTotal = 0;
  const orderItemsData = [];

  for (const entry of cleanItems) {
    const product = productMap.get(entry.productId);
    if (!product) continue;
    const price = Math.round(Number(product.price) || 0);
    const mrp = Math.max(price, Math.round(price * 1.15));
    itemTotal += price * entry.quantity;
    mrpTotal += mrp * entry.quantity;
    orderItemsData.push({
      productId: product.id,
      productName: product.name,
      unit: product.unit,
      category: product.category,
      quantity: entry.quantity,
      price: price * entry.quantity,
      mrp: mrp * entry.quantity,
      imageUrl: product.imageUrl || null,
    });
  }

  if (orderItemsData.length === 0) {
    const err = new Error('No matching products found for this order.');
    err.statusCode = 400;
    throw err;
  }

  const handlingFee = 5;
  const discount = Math.max(0, Number(promoDiscount) || 0);
  const totalAmount = Math.max(0, itemTotal + handlingFee - discount);
  const orderNumber = `#NK${Date.now().toString().slice(-6)}${Math.floor(10 + Math.random() * 89)}`;

  const created = await prisma.order.create({
    data: {
      orderNumber,
      customerId: Number(customerId),
      status: 'delivered',
      itemTotal,
      mrpTotal,
      handlingFee,
      promoDiscount: discount,
      totalAmount,
      receiverName: String(receiverName || 'User').trim(),
      receiverPhone: String(receiverPhone || '').trim(),
      deliveryAddress: String(deliveryAddress || '').trim(),
      arrivedIn: 'Fast Delivery',
      items: {
        create: orderItemsData,
      },
    },
    include: { items: true },
  });

  return formatOrder(created);
}

module.exports = {
  listOrdersByCustomer,
  getOrderById,
  createOrder,
};
