require('dotenv').config();
const { chromium } = require('playwright');
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { PrismaMariaDb } = require('@prisma/adapter-mariadb');
const { PrismaClient } = require('@prisma/client');

const adapter = new PrismaMariaDb(process.env.DATABASE_URL);
const prisma = new PrismaClient({ adapter });

const PROD_IMG_DIR = path.join(__dirname, 'public', 'images', 'products');
const THUMB_IMG_DIR = path.join(__dirname, 'public', 'images', 'thumbnails');
const PROFILE_DIR = path.join(__dirname, '.combined_browser_session');

fs.mkdirSync(PROD_IMG_DIR, { recursive: true });
fs.mkdirSync(THUMB_IMG_DIR, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function waitForEnter(msg) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(`\n${msg}\n>>> Press ENTER to continue... `, () => {
      rl.close();
      resolve();
    });
  });
}

function toFullHdZeptoUrl(rawUrl) {
  if (!rawUrl) return null;
  let url = String(rawUrl).trim().split('?')[0];
  if (!url.startsWith('http')) {
    url = `https://cdn.zeptonow.com/production/${url.replace(/^\/+/, '')}`;
  }
  if (url.includes('/ik-seo/tr:')) {
    return url.replace(/\/ik-seo\/tr:[^/]+\//, '/');
  }
  return url;
}

function toFullHdBlinkitUrl(rawUrl) {
  if (!rawUrl) return null;
  let url = String(rawUrl).trim().split('?')[0];
  if (!url.startsWith('http')) {
    url = `https://cdn.grofers.com/${url.replace(/^\/+/, '')}`;
  }
  return url;
}

function isValidProductImg(url) {
  if (!url) return false;
  if (!url.includes('zeptonow.com') && !url.includes('grofers.com') && !url.includes('blinkit.com')) return false;
  if (/icon|badge|logo|banner|offer|veg|non-veg|timer|rating|placeholder|sprite|arrow|cart|search|header/i.test(url)) return false;
  return true;
}

function cleanBrandName(rawBrand, productName, categorySlug) {
  const b = String(rawBrand || '').trim();
  const firstWord = String(productName || '').trim().split(' ')[0]?.toLowerCase();
  if (!b || b.toLowerCase() === 'local' || b.toLowerCase() === firstWord) {
    if (['fruits-vegetables', 'meat-fish-eggs'].includes(categorySlug)) return 'Fresh Farm';
    return 'NambaKadai Choice';
  }
  return b;
}

function extractAnyPdpFromJson(payload, isBlinkit) {
  const result = { name: '', brand: '', unit: '', price: 0, images: [] };

  function walk(node) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      node.forEach(walk);
      return;
    }

    if (Array.isArray(node.assets)) {
      for (const asset of node.assets) {
        if (asset?.asset_type === 'image' && asset?.image_url) {
          const hd = toFullHdBlinkitUrl(asset.image_url);
          if (isValidProductImg(hd) && !result.images.includes(hd)) result.images.push(hd);
        }
      }
    }

    if (node.media_content?.media_type === 'image' && node.media_content?.image?.url) {
      const hd = toFullHdBlinkitUrl(node.media_content.image.url);
      if (isValidProductImg(hd) && !result.images.includes(hd)) result.images.push(hd);
    }

    const product = node.product || node;
    const variant = node.productVariant || node;

    if ((product.name || product.productName || node.child_widget_title) && !result.name) {
      result.name = String(product.name || product.productName || node.child_widget_title).trim();
    }
    if ((product.brand || node.brand_name) && !result.brand) {
      result.brand = String(product.brand || node.brand_name).trim();
    }
    if ((variant.formattedPacksize || variant.packsize || node.variant_info) && !result.unit) {
      result.unit = String(variant.formattedPacksize || variant.packsize || node.variant_info).trim();
    }

    const rawPrice =
      variant.discountedSellingPrice ||
      variant.sellingPrice ||
      node.selling_price ||
      node.price ||
      variant.mrp ||
      product.mrp;

    if (rawPrice && !result.price) {
      const num = Number(rawPrice);
      if (!Number.isNaN(num) && num > 0) {
        result.price = num > 5000 ? +(num / 100).toFixed(2) : +num.toFixed(2);
      }
    }

    const imgArrays = [variant.images, product.images, node.sliding_images, node.product_images];
    for (const arr of imgArrays) {
      if (Array.isArray(arr)) {
        for (const item of arr) {
          const rawPath = typeof item === 'string' ? item : item?.path || item?.url || item?.image_url;
          const hd = isBlinkit ? toFullHdBlinkitUrl(rawPath) : toFullHdZeptoUrl(rawPath);
          if (isValidProductImg(hd) && !result.images.includes(hd)) result.images.push(hd);
        }
      }
    }

    Object.values(node).forEach(walk);
  }

  walk(payload);
  return result;
}

async function downloadHdImage(url, filenameBase, referer) {
  const candidates = [url];
  if (url.includes('cdn.zeptonow.com/production/cms/')) {
    candidates.push(
      url.replace(
        'https://cdn.zeptonow.com/production/',
        'https://cdn.zeptonow.com/production/ik-seo/tr:w-1080,ar-1024-1024,pr-true,f-auto,q-95/'
      )
    );
  }

  for (const candidateUrl of candidates) {
    try {
      const res = await fetch(candidateUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
          Referer: referer
        }
      });
      if (!res.ok) continue;

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.startsWith('image/')) continue;

      const ext = contentType.includes('webp') ? '.webp' : contentType.includes('png') ? '.png' : '.jpg';
      const filename = `${filenameBase}${ext}`;
      const fullPath = path.join(PROD_IMG_DIR, filename);
      const buffer = Buffer.from(await res.arrayBuffer());
      if (buffer.length < 3000) continue;

      fs.writeFileSync(fullPath, buffer);
      return {
        publicPath: `/images/products/${filename}`,
        diskPath: fullPath
      };
    } catch {}
  }
  return null;
}

async function generateCrispThumbnail(sourceDiskPath, prodId) {
  try {
    const thumbFilename = `thumb_prod_${prodId}.webp`;
    const thumbDiskPath = path.join(THUMB_IMG_DIR, thumbFilename);

    await sharp(sourceDiskPath)
      .resize(320, 320, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
      .webp({ quality: 84 })
      .toFile(thumbDiskPath);

    return `/images/thumbnails/${thumbFilename}`;
  } catch {
    return null;
  }
}

async function run() {
  const products = await prisma.product.findMany({ orderBy: { id: 'asc' } });
  console.log(`Loaded ${products.length} products from MySQL.`);

  const context = await chromium.launchPersistentContext(PROFILE_DIR, {
    headless: false,
    viewport: { width: 1366, height: 768 },
    geolocation: { latitude: 12.9654, longitude: 80.2461 },
    permissions: ['geolocation']
  });

  const page = context.pages()[0] || await context.newPage();
  let apiCapturedImages = [];
  let apiMeta = { name: '', brand: '', unit: '', price: 0 };

  page.on('response', async (response) => {
    const url = response.url();
    const contentType = response.headers()['content-type'] || '';
    if (!contentType.includes('application/json')) return;
    if (!url.includes('zepto') && !url.includes('blinkit') && !url.includes('grofers')) return;

    try {
      const json = await response.json();
      const isBlinkit = url.includes('blinkit') || url.includes('grofers');
      const parsed = extractAnyPdpFromJson(json, isBlinkit);
      if (parsed.images.length > 0) {
        for (const img of parsed.images) {
          if (!apiCapturedImages.includes(img)) apiCapturedImages.push(img);
        }
        if (parsed.name && !apiMeta.name) apiMeta.name = parsed.name;
        if (parsed.brand && !apiMeta.brand) apiMeta.brand = parsed.brand;
        if (parsed.unit && !apiMeta.unit) apiMeta.unit = parsed.unit;
        if (parsed.price && !apiMeta.price) apiMeta.price = parsed.price;
      }
    } catch {}
  });

  await page.goto('https://www.zeptonow.com/', { waitUntil: 'domcontentloaded', timeout: 45000 });
  await waitForEnter('Verify Perungudi (600096) location in browser.');

  let upgradedCount = 0;

  for (const prod of products) {
    // ஏற்கனவே thumbnail + HD images இரண்டும் இருந்தால் skip பண்றோம்
    if (String(prod.imageUrl || '').includes('thumb_prod_') && Array.isArray(prod.images) && prod.images.length > 1) {
      upgradedCount++;
      continue;
    }

    const isBlinkit = String(prod.imageUrl || '').includes('blinkit');
    const searchUrl = isBlinkit
      ? `https://blinkit.com/s/?q=${encodeURIComponent(prod.name)}`
      : `https://www.zeptonow.com/search?query=${encodeURIComponent(prod.name)}`;

    await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    await sleep(2000);

    const detailHref = await page.evaluate((blinkitMode) => {
      const sel = blinkitMode ? 'a[href*="/prn/"]' : 'a[href*="/pn/"]';
      return document.querySelector(sel)?.href || null;
    }, isBlinkit).catch(() => null);

    apiCapturedImages = [];
    apiMeta = { name: '', brand: '', unit: '', price: 0 };

    if (detailHref) {
      await page.goto(detailHref, { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
      await sleep(2200);
    }

    const domUrls = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('img'))
        .map((img) => img.currentSrc || img.src)
        .filter(Boolean);
    }).catch(() => []);

    const convertedDomUrls = domUrls
      .map((u) => (isBlinkit ? toFullHdBlinkitUrl(u) : toFullHdZeptoUrl(u)))
      .filter(isValidProductImg);

    const allHdCandidates = [...new Set([...apiCapturedImages, ...convertedDomUrls])].slice(0, 6);

    if (allHdCandidates.length > 0) {
      const referer = isBlinkit ? 'https://blinkit.com/' : 'https://www.zeptonow.com/';
      const savedHdPaths = [];
      let firstDiskPath = null;

      for (let i = 0; i < allHdCandidates.length; i++) {
        const saved = await downloadHdImage(allHdCandidates[i], `hd_prod_${prod.id}_${i + 1}`, referer);
        if (saved) {
          savedHdPaths.push(saved.publicPath);
          if (!firstDiskPath) firstDiskPath = saved.diskPath;
        }
      }

      if (savedHdPaths.length > 0 && firstDiskPath) {
        const thumbPublicPath = await generateCrispThumbnail(firstDiskPath, prod.id);
        const finalName = apiMeta.name || prod.name;
        const finalBrand = cleanBrandName(apiMeta.brand || prod.brand, finalName, prod.category);

        await prisma.product.update({
          where: { id: prod.id },
          data: {
            name: finalName,
            brand: finalBrand,
            unit: apiMeta.unit || prod.unit,
            price: apiMeta.price > 0 ? apiMeta.price : prod.price,
            imageUrl: thumbPublicPath || savedHdPaths[0], // Cards-க்கு 320x320 crisp thumbnail
            images: savedHdPaths                           // Detail page-க்கு 1024x1024 HD gallery
          }
        });

        upgradedCount++;
        console.log(`[#${prod.id}] ${finalName} (${finalBrand}) -> Thumb + ${savedHdPaths.length} HD images`);
      }
    }
  }

  await context.close();

  // Product fallback image கொண்ட categories-க்கும் crisp thumbnail அப்டேட் பண்றோம்
  const categories = await prisma.category.findMany();
  const catImageField = categories.length > 0
    ? ['image', 'imageUrl', 'icon', 'thumbnail'].find((k) => k in categories[0])
    : null;

  if (catImageField) {
    for (const cat of categories) {
      const currentVal = String(cat[catImageField] || '');
      if (!currentVal || currentVal.includes('/images/products/')) {
        const sampleProd = await prisma.product.findFirst({
          where: { category: cat.slug },
          orderBy: { id: 'asc' },
          select: { imageUrl: true }
        });
        if (sampleProd?.imageUrl) {
          await prisma.category.update({
            where: { slug: cat.slug },
            data: { [catImageField]: sampleProd.imageUrl }
          });
        }
      }
    }
  }

  console.log(`\nDONE! Upgraded ${upgradedCount}/${products.length} products with Thumbnails + Full HD Gallery.`);
}

run()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });