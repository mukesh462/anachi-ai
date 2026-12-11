const { prisma } = require('../config/db');

function formatAddress(row) {
  if (!row) return null;
  return {
    id: row.id,
    customerId: row.customerId,
    labelType: row.labelType,
    customLabel: row.customLabel,
    buildingType: row.buildingType,
    completeAddress: row.completeAddress,
    buildingName: row.buildingName,
    landmark: row.landmark,
    areaTitle: row.areaTitle,
    areaSubtitle: row.areaSubtitle,
    receiverName: row.receiverName,
    receiverPhone: row.receiverPhone,
    lat: row.lat !== null && row.lat !== undefined ? Number(row.lat) : null,
    lng: row.lng !== null && row.lng !== undefined ? Number(row.lng) : null,
    isDefault: Boolean(row.isDefault),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

async function listByCustomerId(customerId) {
  const rows = await prisma.customerAddress.findMany({
    where: { customerId: Number(customerId) },
    orderBy: [{ isDefault: 'desc' }, { updatedAt: 'desc' }, { id: 'desc' }],
  });
  return rows.map(formatAddress);
}

async function findByIdForCustomer(addressId, customerId) {
  const row = await prisma.customerAddress.findFirst({
    where: {
      id: Number(addressId),
      customerId: Number(customerId),
    },
  });
  return formatAddress(row);
}

async function createAddress(customerId, data) {
  const numericCustomerId = Number(customerId);

  const created = await prisma.$transaction(async (tx) => {
    const total = await tx.customerAddress.count({
      where: { customerId: numericCustomerId },
    });
    const hasExisting = total > 0;
    const shouldBeDefault = !hasExisting || Boolean(data.isDefault);

    if (shouldBeDefault && hasExisting) {
      await tx.customerAddress.updateMany({
        where: { customerId: numericCustomerId },
        data: { isDefault: false },
      });
    }

    return tx.customerAddress.create({
      data: {
        customerId: numericCustomerId,
        labelType: data.labelType || 'Home',
        customLabel: data.customLabel || null,
        buildingType: data.buildingType || 'Independent house',
        completeAddress: data.completeAddress,
        buildingName: data.buildingName || null,
        landmark: data.landmark || null,
        areaTitle: data.areaTitle || null,
        areaSubtitle: data.areaSubtitle || null,
        receiverName: data.receiverName,
        receiverPhone: data.receiverPhone,
        lat: data.lat ?? null,
        lng: data.lng ?? null,
        isDefault: shouldBeDefault,
      },
    });
  });

  return formatAddress(created);
}

async function updateAddress(addressId, customerId, data) {
  const numericAddressId = Number(addressId);
  const numericCustomerId = Number(customerId);

  const updated = await prisma.$transaction(async (tx) => {
    const existing = await tx.customerAddress.findFirst({
      where: {
        id: numericAddressId,
        customerId: numericCustomerId,
      },
    });
    if (!existing) return null;

    if (data.isDefault === true) {
      await tx.customerAddress.updateMany({
        where: { customerId: numericCustomerId },
        data: { isDefault: false },
      });
    }

    const allowedFields = [
      'labelType',
      'customLabel',
      'buildingType',
      'completeAddress',
      'buildingName',
      'landmark',
      'areaTitle',
      'areaSubtitle',
      'receiverName',
      'receiverPhone',
      'lat',
      'lng',
      'isDefault',
    ];

    const updateData = {};
    for (const field of allowedFields) {
      if (data[field] !== undefined) {
        updateData[field] = data[field];
      }
    }

    if (Object.keys(updateData).length === 0) {
      return existing;
    }

    return tx.customerAddress.update({
      where: { id: numericAddressId },
      data: updateData,
    });
  });

  return formatAddress(updated);
}

async function setDefaultAddress(addressId, customerId) {
  const numericAddressId = Number(addressId);
  const numericCustomerId = Number(customerId);

  const updated = await prisma.$transaction(async (tx) => {
    const existing = await tx.customerAddress.findFirst({
      where: {
        id: numericAddressId,
        customerId: numericCustomerId,
      },
    });
    if (!existing) return null;

    await tx.customerAddress.updateMany({
      where: { customerId: numericCustomerId },
      data: { isDefault: false },
    });

    return tx.customerAddress.update({
      where: { id: numericAddressId },
      data: { isDefault: true },
    });
  });

  return formatAddress(updated);
}

async function deleteAddress(addressId, customerId) {
  const numericAddressId = Number(addressId);
  const numericCustomerId = Number(customerId);

  return prisma.$transaction(async (tx) => {
    const existing = await tx.customerAddress.findFirst({
      where: {
        id: numericAddressId,
        customerId: numericCustomerId,
      },
    });
    if (!existing) return false;

    await tx.customerAddress.delete({
      where: { id: numericAddressId },
    });

    if (existing.isDefault) {
      const nextAddress = await tx.customerAddress.findFirst({
        where: { customerId: numericCustomerId },
        orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
      });
      if (nextAddress) {
        await tx.customerAddress.update({
          where: { id: nextAddress.id },
          data: { isDefault: true },
        });
      }
    }

    return true;
  });
}

module.exports = {
  listByCustomerId,
  findByIdForCustomer,
  createAddress,
  updateAddress,
  setDefaultAddress,
  deleteAddress,
};
