const categoryModel = require('../models/categoryModel');
const productModel = require('../models/productModel');
const AppError = require('../utils/AppError');

async function listCategories(req, res, next) {
  try {
    const includeInactive = req.query.includeInactive === 'true';
    const categories = await categoryModel.listCategories({ includeInactive });
    return res.status(200).json({
      success: true,
      data: { categories },
    });
  } catch (error) {
    return next(error);
  }
}

async function listProducts(req, res, next) {
  try {
    const { category, search, inStock, page, limit } = req.query;
    const result = await productModel.listProducts({
      category: category ? String(category) : undefined,
      search: search ? String(search) : undefined,
      inStock: inStock !== undefined ? inStock === 'true' : undefined,
      page: page ? Number.parseInt(page, 10) : 1,
      limit: limit ? Number.parseInt(limit, 10) : 100,
    });

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

async function getProductById(req, res, next) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (Number.isNaN(id) || id <= 0) {
      throw new AppError('Invalid product ID', 400, 'INVALID_PRODUCT_ID');
    }

    const product = await productModel.findById(id);
    if (!product) {
      throw new AppError('Product not found', 404, 'PRODUCT_NOT_FOUND');
    }

    return res.status(200).json({
      success: true,
      data: { product },
    });
  } catch (error) {
    return next(error);
  }
}

async function getHomeFeed(_req, res, next) {
  try {
    const [categories, allProductsResult] = await Promise.all([
      categoryModel.listCategories({ includeInactive: false }),
      productModel.listProducts({ inStock: true, page: 1, limit: 200 }),
    ]);

    const products = allProductsResult.products || [];
    const byCategory = new Map();
    for (const product of products) {
      if (!byCategory.has(product.category)) {
        byCategory.set(product.category, []);
      }
      byCategory.get(product.category).push(product);
    }

    const hydratedCategories = categories.map((cat) => {
      const catProducts = byCategory.get(cat.slug) || [];
      return {
        ...cat,
        imageUrl: cat.imageUrl || catProducts[0]?.imageUrl || null,
      };
    });

    const bestSellers = products.slice(0, 8);
    const sections = hydratedCategories
      .map((cat) => ({
        slug: cat.slug,
        titleEn: cat.nameEn,
        titleTa: cat.nameTa || cat.nameEn,
        items: (byCategory.get(cat.slug) || []).slice(0, 8),
      }))
      .filter((sec) => sec.items.length > 0);

    return res.status(200).json({
      success: true,
      data: {
        promoBanner: {
          badgeEn: 'ANACHI KADAI SPECIAL',
          badgeTa: 'அண்ணாச்சி கடை சிறப்பு',
          titleEn: 'Briyani & Masala Festival!',
          titleTa: 'பிரியாணி & மசாலா திருவிழா!',
          subtitleEn: '25% OFF on Seeraga Samba Rice & Spices',
          subtitleTa: 'சீரக சம்பா அரிசி & மசாலாக்களுக்கு 25% தள்ளுபடி',
        },
        categories: hydratedCategories,
        bestSellers,
        sections,
      },
    });
  } catch (error) {
    return next(error);
  }
}

async function proxyImage(req, res, next) {
  try {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    if (!rawUrl || (!rawUrl.startsWith('https://') && !rawUrl.startsWith('http://'))) {
      throw new AppError('Valid image URL is required', 400, 'INVALID_IMAGE_URL');
    }

    const upstream = await fetch(rawUrl, {
      headers: {
        'User-Agent': 'AnachiKadaiApp/1.0 (https://anachikadai.in; contact@anachikadai.in)',
        Accept: 'image/*,*/*;q=0.8',
      },
      redirect: 'follow',
    });

    if (!upstream.ok) {
      return res.status(upstream.status).end();
    }

    const contentType = upstream.headers.get('content-type') || 'image/jpeg';
    const arrayBuffer = await upstream.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    return res.status(200).send(buffer);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getHomeFeed,
  listCategories,
  listProducts,
  getProductById,
  proxyImage,
};
