const { prisma } = require('../config/db');
const productModel = require('../models/productModel');
const AppError = require('../utils/AppError');

const TAMIL_GROCERY_DICTIONARY = [
  ['பிரியாணி அரிசி', ['basmati', 'seeraga samba', 'biryani rice', 'biryani']],
  ['சீரக சம்பா', ['seeraga samba', 'samba']],
  ['பாசுமதி', ['basmati']],
  ['பொன்னி அரிசி', ['ponni', 'rice']],
  ['இட்லி அரிசி', ['idli rice']],
  ['அரிசி', ['rice', 'ponni', 'basmati']],
  ['பால்', ['milk', 'paal']],
  ['டீத்தூள்', ['tea', 'dust']],
  ['தேயிலை', ['tea', 'dust']],
  ['டீ', ['tea']],
  ['சர்க்கரை', ['sugar']],
  ['சீனி', ['sugar']],
  ['இஞ்சி', ['ginger']],
  ['பிஸ்கட்', ['biscuit']],
  ['ஆரோக்கியா', ['arokya']],
  ['ஆரோக்கிய', ['arokya']],
  ['பிரிட்டானியா', ['britannia']],
  ['ஆச்சி', ['aachi']],
  ['சக்தி', ['sakthi']],
  ['டாடா', ['tata']],
  ['மசாலா', ['masala']],
  ['கரம் மசாலா', ['garam masala']],
  ['சிக்கன் மசாலா', ['chicken masala']],
  ['மிளகாய் தூள்', ['chilli powder', 'chilli']],
  ['மல்லி தூள்', ['coriander powder', 'coriander']],
  ['மஞ்சள் தூள்', ['turmeric']],
  ['எண்ணெய்', ['oil']],
  ['நல்லெண்ணெய்', ['sesame oil', 'gingelly oil']],
  ['கடலை எண்ணெய்', ['groundnut oil']],
  ['சமையல் எண்ணெய்', ['sunflower oil', 'cooking oil', 'oil']],
  ['பருப்பு', ['dal', 'paruppu']],
  ['துவரம் பருப்பு', ['toor dal', 'thuvaram']],
  ['உளுத்தம் பருப்பு', ['urad dal']],
  ['காபி', ['coffee']],
  ['தயிர்', ['curd']],
  ['நெய்', ['ghee']],
  ['வெண்ணெய்', ['butter']],
  ['உப்பு', ['salt']],
  ['மாவு', ['flour', 'atta', 'maida']],
  ['கோதுமை மாவு', ['atta', 'wheat flour']],
  ['ரவை', ['rava', 'sooji']],
];

const TAMIL_QUANTITY_WORDS = [
  ['கால் லிட்டர்', '250ml'],
  ['அரை லிட்டர்', '500ml'],
  ['ஒரு லிட்டர்', '1l'],
  ['கால் கிலோ', '250g'],
  ['அரை கிலோ', '500g'],
  ['ஒரு கிலோ', '1kg'],
];

const UNIT_TOKEN_REGEX = /^\d+(?:\.\d+)?\s*(?:g|gm|gms|kg|kgs|ml|l|ltr|pack|pcs|pc)$/i;
const PURE_UNIT_WORDS = new Set([
  'g', 'gm', 'gms', 'kg', 'kgs', 'ml', 'l', 'ltr', 'pack', 'pcs', 'pc',
]);

function normalizeUnit(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/\s+/g, '')
    .trim();
}

function translateTamilQuery(rawQuery) {
  let working = String(rawQuery || '').trim();
  const expandedGroups = [];

  for (const [tamilQty, normUnit] of TAMIL_QUANTITY_WORDS) {
    if (working.includes(tamilQty)) {
      working = working.replace(new RegExp(tamilQty, 'g'), ` ${normUnit} `);
    }
  }

  for (const [tamilTerm, englishSynonyms] of TAMIL_GROCERY_DICTIONARY) {
    if (working.includes(tamilTerm)) {
      expandedGroups.push(englishSynonyms);
      working = working.replace(new RegExp(tamilTerm, 'g'), ' ');
    }
  }

  // Strip remaining Tamil punctuation/words after dictionary expansion, keep ASCII/Latin tokens
  const remainingTokens = working
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);

  return {
    expandedGroups,
    remainingTokens,
  };
}

function buildSearchGroups(cleanQuery) {
  const { expandedGroups, remainingTokens } = translateTamilQuery(cleanQuery);
  const unitTokens = [];
  const coreGroups = [...expandedGroups];

  for (const token of remainingTokens) {
    const lower = token.toLowerCase();
    if (UNIT_TOKEN_REGEX.test(lower) || PURE_UNIT_WORDS.has(lower) || /^\d+$/.test(lower)) {
      unitTokens.push(normalizeUnit(lower));
    } else if (/^[a-z0-9._-]+$/i.test(lower) && lower.length >= 2) {
      coreGroups.push([lower]);
    }
  }

  // Deduplicate flattened tokens for OR/scoring
  const flatTokens = Array.from(
    new Set(coreGroups.flat().map((t) => t.toLowerCase()))
  );

  return { coreGroups, flatTokens, unitTokens };
}

function scoreCandidate(row, coreGroups, unitTokens) {
  const nameLower = String(row.name || '').toLowerCase();
  const brandLower = String(row.brand || '').toLowerCase();
  const categoryLower = String(row.category || '').toLowerCase();
  const unitNorm = normalizeUnit(row.unit);

  let score = 0;
  let matchedGroups = 0;

  for (const group of coreGroups) {
    let groupMatched = false;
    for (const synonym of group) {
      if (nameLower.includes(synonym)) {
        score += 12;
        groupMatched = true;
        break;
      }
      if (brandLower.includes(synonym)) {
        score += 8;
        groupMatched = true;
        break;
      }
      if (categoryLower.includes(synonym)) {
        score += 5;
        groupMatched = true;
        break;
      }
    }
    if (groupMatched) matchedGroups += 1;
  }

  let unitMatched = true;
  if (unitTokens.length > 0) {
    unitMatched = unitTokens.some(
      (u) => unitNorm.includes(u) || u.includes(unitNorm)
    );
    if (unitMatched) {
      score += 8;
    }
  }

  if (row.inStock) {
    score += 3;
  }

  return { score, matchedGroups, unitMatched };
}

async function searchSingleProduct(query) {
  const cleanQuery = String(query || '').trim();
  if (!cleanQuery) {
    throw new AppError('Product search query is required.', 400, 'QUERY_REQUIRED');
  }

  // 1. Direct full-query substring match
  const exactRows = await prisma.product.findMany({
    where: {
      OR: [
        { name: { contains: cleanQuery } },
        { brand: { contains: cleanQuery } },
      ],
    },
    include: { categoryRef: true },
    orderBy: [{ inStock: 'desc' }, { id: 'asc' }],
    take: 5,
  });

  if (exactRows.length > 0) {
    return productModel.formatProduct(exactRows[0]);
  }

  const { coreGroups, flatTokens, unitTokens } = buildSearchGroups(cleanQuery);
  if (flatTokens.length === 0) {
    return null;
  }

  // 2. Query candidates matching any translated/core token
  const candidateRows = await prisma.product.findMany({
    where: {
      OR: flatTokens.flatMap((token) => [
        { name: { contains: token } },
        { brand: { contains: token } },
        { category: { contains: token } },
      ]),
    },
    include: { categoryRef: true },
    orderBy: [{ inStock: 'desc' }, { price: 'asc' }],
    take: 40,
  });

  if (candidateRows.length === 0) {
    return null;
  }

  const scored = candidateRows
    .map((row) => ({
      row,
      ...scoreCandidate(row, coreGroups, unitTokens),
    }))
    .filter((item) => item.matchedGroups > 0)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) {
    return null;
  }

  const best = scored[0];
  const formatted = productModel.formatProduct(best.row);

  // If user requested a specific unit/size and it wasn't matched, attach available sizes
  if (unitTokens.length > 0 && !best.unitMatched) {
    const baseName = best.row.name.split(' ').slice(0, 2).join(' ');
    const siblings = candidateRows
      .filter((r) => r.name.toLowerCase().includes(baseName.toLowerCase()))
      .map((r) => ({ id: r.id, name: r.name, unit: r.unit, price: Number(r.price) }));
    formatted.exactSizeAvailable = false;
    formatted.availableSizes = siblings;
  }

  return formatted;
}

async function listFilteredProducts({
  query,
  brand,
  sortBy = 'default',
  page = 1,
  limit = 6,
} = {}) {
  const combinedTerm = [brand, query].filter(Boolean).join(' ').trim();
  if (!combinedTerm) {
    throw new AppError('Brand or query is required.', 400, 'QUERY_REQUIRED');
  }

  const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
  const safeLimit = Math.min(24, Math.max(1, Number.parseInt(limit, 10) || 6));
  const skip = (safePage - 1) * safeLimit;

  const { flatTokens } = buildSearchGroups(combinedTerm);
  const searchTokens =
    flatTokens.length > 0
      ? flatTokens
      : combinedTerm
          .split(/\s+/)
          .map((t) => t.trim().toLowerCase())
          .filter((t) => t.length >= 2);

  const where = {
    OR: searchTokens.flatMap((token) => [
      { name: { contains: token } },
      { brand: { contains: token } },
      { category: { contains: token } },
    ]),
  };

  const orderBy =
    sortBy === 'price_asc'
      ? [{ inStock: 'desc' }, { price: 'asc' }, { id: 'asc' }]
      : sortBy === 'price_desc'
        ? [{ inStock: 'desc' }, { price: 'desc' }, { id: 'asc' }]
        : [{ inStock: 'desc' }, { id: 'asc' }];

  const [rows, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: { categoryRef: true },
      orderBy,
      skip,
      take: safeLimit,
    }),
    prisma.product.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  return {
    brand: combinedTerm,
    products: rows.map(productModel.formatProduct),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
      hasNextPage: safePage < totalPages,
    },
  };
}

// Backwards-compatible alias
async function listBrandProducts(params) {
  return listFilteredProducts(params);
}

async function searchMultipleItems(items = []) {
  const cleanItems = Array.isArray(items) ? items : [];
  const resolved = [];
  const missingQueries = [];

  for (const entry of cleanItems) {
    const query =
      typeof entry === 'string'
        ? entry
        : String(entry?.query || entry?.name || '').trim();
    if (!query) continue;

    const quantity = Math.max(1, Number(entry?.quantity) || 1);
    const product = await searchSingleProduct(query);
    if (product) {
      resolved.push({
        ...product,
        requestedQuantity: quantity,
      });
    } else {
      missingQueries.push(query);
    }
  }

  const totalAmount = Number(
    resolved
      .reduce((sum, p) => sum + Number(p.price) * (p.requestedQuantity || 1), 0)
      .toFixed(2)
  );

  return {
    products: resolved,
    totalAmount,
    missingQueries,
  };
}

module.exports = {
  translateTamilQuery,
  searchSingleProduct,
  listFilteredProducts,
  listBrandProducts,
  searchMultipleItems,
};
