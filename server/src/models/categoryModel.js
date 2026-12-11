const { prisma } = require('../config/db');

function formatCategory(row) {
  if (!row) return null;
  return {
    id: row.id,
    slug: row.slug,
    nameEn: row.nameEn,
    nameTa: row.nameTa,
    imageUrl: row.imageUrl,
    sortOrder: row.sortOrder,
    isActive: Boolean(row.isActive),
    productCount: row._count?.products ?? 0,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

async function listCategories({ includeInactive = false } = {}) {
  const rows = await prisma.category.findMany({
    where: includeInactive ? undefined : { isActive: true },
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    include: {
      _count: {
        select: { products: true },
      },
    },
  });
  return rows.map(formatCategory);
}

async function findBySlug(slug) {
  const row = await prisma.category.findUnique({
    where: { slug },
    include: {
      _count: {
        select: { products: true },
      },
    },
  });
  return formatCategory(row);
}

module.exports = {
  listCategories,
  findBySlug,
};
