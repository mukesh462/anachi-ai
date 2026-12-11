const fs = require('fs');
const path = require('path');
const { prisma } = require('../config/db');

const PRODUCTS_IMG_DIR = path.join(
  __dirname,
  '..',
  '..',
  'public',
  'images',
  'products'
);

const SMALL_PRODUCT_IMAGES = (() => {
  const small = new Set();
  try {
    if (fs.existsSync(PRODUCTS_IMG_DIR)) {
      for (const file of fs.readdirSync(PRODUCTS_IMG_DIR)) {
        const fullPath = path.join(PRODUCTS_IMG_DIR, file);
        const stat = fs.statSync(fullPath);
        if (stat.isFile() && stat.size < 15000) {
          small.add(file);
        }
      }
    }
  } catch {
    // Ignore filesystem scan errors and fall back to raw image list
  }
  return small;
})();

function getUrlBasename(url) {
  return String(url || '').split('?')[0].split('/').pop() || '';
}

function isLowQualityImage(url) {
  const lower = String(url || '').toLowerCase();
  const base = getUrlBasename(url);
  return (
    lower.includes('/thumbnails/') ||
    lower.includes('thumb_') ||
    lower.endsWith('.svg') ||
    SMALL_PRODUCT_IMAGES.has(base) ||
    /_1\.(?:jpg|jpeg|png|webp)$/i.test(base)
  );
}

function filterHdImages(rawImages, fallbackUrl) {
  const list = Array.isArray(rawImages) && rawImages.length > 0 ? rawImages : [fallbackUrl];
  const valid = list.filter(Boolean);
  const hd = valid.filter((url) => !isLowQualityImage(url));
  if (hd.length > 0) return hd;
  const nonThumb = valid.filter(
    (url) =>
      !String(url).toLowerCase().includes('/thumbnails/') &&
      !String(url).toLowerCase().endsWith('.svg')
  );
  return nonThumb.length > 0 ? nonThumb : valid;
}

function formatProduct(row) {
  if (!row) return null;
  const hdImages = filterHdImages(row.images, row.imageUrl);
  return {
    id: row.id,
    name: row.name,
    brand: row.brand,
    category: row.category,
    unit: row.unit,
    price: Number(row.price),
    imageUrl: hdImages[0] || row.imageUrl,
    images: hdImages,
    barcode: row.barcode,
    inStock: Boolean(row.inStock),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    ...(row.categoryRef
      ? {
          categoryInfo: {
            slug: row.categoryRef.slug,
            nameEn: row.categoryRef.nameEn,
            nameTa: row.categoryRef.nameTa,
          },
        }
      : {}),
  };
}

async function listProducts({
  category,
  search,
  inStock,
  page = 1,
  limit = 50,
} = {}) {
  const where = {};

  if (category && category !== 'all') {
    where.category = String(category).trim();
  }

  if (inStock !== undefined) {
    where.inStock = Boolean(inStock);
  }

  if (search && String(search).trim()) {
    const q = String(search).trim();
    where.OR = [
      { name: { contains: q } },
      { brand: { contains: q } },
      { category: { contains: q } },
    ];
  }

  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 300);
  const safePage = Math.max(Number(page) || 1, 1);
  const skip = (safePage - 1) * safeLimit;

  const [rows, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip,
      take: safeLimit,
      orderBy: { id: 'asc' },
      include: {
        categoryRef: {
          select: {
            slug: true,
            nameEn: true,
            nameTa: true,
          },
        },
      },
    }),
    prisma.product.count({ where }),
  ]);

  return {
    products: rows.map(formatProduct),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit),
    },
  };
}

async function findById(id) {
  const row = await prisma.product.findUnique({
    where: { id: Number(id) },
    include: {
      categoryRef: {
        select: {
          slug: true,
          nameEn: true,
          nameTa: true,
        },
      },
    },
  });
  return formatProduct(row);
}

module.exports = {
  formatProduct,
  listProducts,
  findById,
};
