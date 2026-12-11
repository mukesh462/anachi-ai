const { prisma } = require('../config/db');

async function createOtp({ phone, otpHash, lang = 'en', expiresAt }) {
  return prisma.$transaction(async (tx) => {
    await tx.customerOtp.updateMany({
      where: {
        phone,
        isUsed: false,
      },
      data: {
        isUsed: true,
      },
    });

    const created = await tx.customerOtp.create({
      data: {
        phone,
        otpHash,
        lang,
        expiresAt,
      },
    });

    return created.id;
  });
}

async function findLatestByPhone(phone) {
  return prisma.customerOtp.findFirst({
    where: { phone },
    orderBy: { id: 'desc' },
  });
}

async function incrementAttempts(id) {
  await prisma.customerOtp.update({
    where: { id: Number(id) },
    data: {
      attempts: {
        increment: 1,
      },
    },
  });
}

async function markAsUsed(id) {
  await prisma.customerOtp.update({
    where: { id: Number(id) },
    data: { isUsed: true },
  });
}

module.exports = {
  createOtp,
  findLatestByPhone,
  incrementAttempts,
  markAsUsed,
};
