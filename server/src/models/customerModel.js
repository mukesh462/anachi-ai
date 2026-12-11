const { prisma } = require('../config/db');

function formatCustomer(row) {
  if (!row) return null;
  return {
    id: row.id,
    phone: row.phone,
    countryCode: row.countryCode,
    name: row.name,
    email: row.email,
    preferredLang: row.preferredLang,
    isVerified: Boolean(row.isVerified),
    isActive: Boolean(row.isActive),
    lastLoginAt: row.lastLoginAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

async function findById(id) {
  const customer = await prisma.customer.findFirst({
    where: {
      id: Number(id),
      deletedAt: null,
      isActive: true,
    },
  });
  return formatCustomer(customer);
}

async function findByPhone(phone) {
  return prisma.customer.findUnique({
    where: { phone },
  });
}

async function upsertOnLogin({ phone, preferredLang = 'en' }) {
  const existing = await findByPhone(phone);

  if (existing) {
    const updated = await prisma.customer.update({
      where: { id: existing.id },
      data: {
        isVerified: true,
        isActive: true,
        deletedAt: null,
        preferredLang,
        lastLoginAt: new Date(),
      },
    });

    return {
      customer: formatCustomer(updated),
      isNewUser: Boolean(existing.deletedAt),
    };
  }

  const created = await prisma.customer.create({
    data: {
      phone,
      countryCode: '+91',
      name: 'User',
      preferredLang,
      isVerified: true,
      isActive: true,
      lastLoginAt: new Date(),
    },
  });

  return {
    customer: formatCustomer(created),
    isNewUser: true,
  };
}

async function updateProfile(id, { name, email, preferredLang }) {
  const data = {};
  if (name !== undefined) data.name = name;
  if (email !== undefined) data.email = email;
  if (preferredLang !== undefined) data.preferredLang = preferredLang;

  if (Object.keys(data).length === 0) {
    return findById(id);
  }

  const existing = await findById(id);
  if (!existing) return null;

  const updated = await prisma.customer.update({
    where: { id: Number(id) },
    data,
  });
  return formatCustomer(updated);
}

async function updateLanguage(id, preferredLang) {
  const existing = await findById(id);
  if (!existing) return null;

  const updated = await prisma.customer.update({
    where: { id: Number(id) },
    data: { preferredLang },
  });
  return formatCustomer(updated);
}

async function softDelete(id) {
  const result = await prisma.customer.updateMany({
    where: {
      id: Number(id),
      deletedAt: null,
    },
    data: {
      isActive: false,
      deletedAt: new Date(),
    },
  });
  return result.count > 0;
}

module.exports = {
  findById,
  findByPhone,
  upsertOnLogin,
  updateProfile,
  updateLanguage,
  softDelete,
};
