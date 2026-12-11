const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const IMG_DIR = path.join(__dirname, 'public', 'images', 'products');
const PROFILE_DIR = path.join(__dirname, '.combined_browser_session');
fs.mkdirSync(IMG_DIR, { recursive: true });

const CATEGORIES = [
  { slug: 'fruits-vegetables', name: 'Fruits & Vegetables', queries: ['fresh vegetables', 'fresh fruits', 'tomato onion potato'] },
  { slug: 'dairy-bread-eggs', name: 'Dairy, Bread & Eggs', queries: ['aavin milk', 'arokya curd', 'bread butter eggs'] },
  { slug: 'atta-rice-oil-dals', name: 'Atta, Rice, Oil & Dals', queries: ['ponni rice', 'toor dal urad dal', 'gold winner oil'] },
  { slug: 'meat-fish-eggs', name: 'Meat, Fish & Eggs', queries: ['fresh chicken', 'fish prawns', 'farm eggs'] },
  { slug: 'masala-dry-fruits', name: 'Masala & Dry Fruits', queries: ['aachi sakthi masala', 'almonds cashews', 'turmeric chilli powder'] },
  { slug: 'breakfast-sauces', name: 'Breakfast & Sauces', queries: ['corn flakes oats', 'tomato ketchup jam', 'peanut butter'] },
  { slug: 'packaged-food', name: 'Packaged Food', queries: ['maggi noodles', 'pasta ready to eat', 'mtr masala mix'] },
  { slug: 'zepto-cafe', name: 'Zepto Cafe', queries: ['cold coffee', 'croissant sandwich', 'samosa puff'] },
  { slug: 'tea-coffee-more', name: 'Tea, Coffee & More', queries: ['red label 3 roses tea', 'bru sunrise coffee', 'boost horlicks'] },
  { slug: 'ice-creams-more', name: 'Ice Creams & More', queries: ['arun ice cream', 'kwality walls amul', 'cone tub ice cream'] },
  { slug: 'frozen-food', name: 'Frozen Food', queries: ['mccain french fries', 'frozen peas nuggets', 'frozen paratha'] },
  { slug: 'sweet-cravings', name: 'Sweet Cravings', queries: ['cadbury dairy milk', 'gulab jamun', 'kitkat perk'] },
  { slug: 'cold-drinks-juices', name: 'Cold Drinks & Juices', queries: ['real tropicana juice', 'coca cola sprite', 'tender coconut water'] },
  { slug: 'munchies', name: 'Munchies', queries: ['lays kurkure', 'bhujia mixture', 'popcorn nachos'] },
  { slug: 'biscuits-cookies', name: 'Biscuits & Cookies', queries: ['britannia good day', 'oreo bourbon', 'little hearts marie'] },
  { slug: 'paan-corner', name: 'Paan Corner', queries: ['orbit chewing gum', 'lighter', 'mouth freshener'] },
  { slug: 'organic-healthy-living', name: 'Organic & Healthy Living', queries: ['organic dal rice', 'millets quinoa', 'honey green tea'] },
  { slug: 'personal-care-studio', name: 'Personal Care Studio', queries: ['lakme maybelline', 'lip balm moisturizer', 'hair serum'] },
  { slug: 'skincare', name: 'Skincare', queries: ['cetaphil face wash', 'sunscreen lotion', 'nivea ponds cream'] },
  { slug: 'makeup-beauty', name: 'Makeup & Beauty', queries: ['compact powder foundation', 'kajal eyeliner', 'lipstick'] },
  { slug: 'fragrance', name: 'Fragrance', queries: ['fogg wild stone perfume', 'deodorant body spray', 'perfume'] },
  { slug: 'bath-body', name: 'Bath & Body', queries: ['colgate toothpaste', 'cinthol lifebuoy soap', 'body wash'] },
  { slug: 'haircare', name: 'Haircare', queries: ['head and shoulders shampoo', 'himalaya shampoo', 'coconut hair oil'] },
  { slug: 'baby-care', name: 'Baby Care', queries: ['pampers diapers', 'himalaya baby lotion', 'baby wipes'] },
  { slug: 'protein-nutrition', name: 'Protein & Nutrition', queries: ['whey protein', 'protein bar', 'multivitamin'] },
  { slug: 'pharmacy-wellness', name: 'Pharmacy & Wellness', queries: ['dettol antiseptic', 'band aid pain relief', 'ors drink'] },
  { slug: 'feminine-hygiene', name: 'Feminine Hygiene', queries: ['stayfree whisper pads', 'vwash', 'sanitary napkins'] },
  { slug: 'sexual-wellness', name: 'Sexual Wellness', queries: ['durex condoms', 'lubricant gel', 'manforce'] },
  { slug: 'home-office', name: 'Home & Office', queries: ['tissue paper', 'fevistick stationery', 'odonil freshener'] },
  { slug: 'kitchenware-appliances', name: 'Kitchenware & Appliances', queries: ['pressure cooker', 'mixer grinder', 'non stick tawa'] },
  { slug: 'cleaning-essentials', name: 'Cleaning Essentials', queries: ['surf excel liquid', 'exo vim dishwash', 'harpic lizol'] },
  { slug: 'electronics', name: 'Electronics', queries: ['earbuds earphones', 'charging cable', 'trimmer'] },
  { slug: 'pet-care', name: 'Pet Care', queries: ['pedigree dog food', 'whiskas cat food', 'pet treats'] }
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function waitForEnter(message) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(`\n${message}\n>>> Press ENTER in terminal to continue... `, () => {
      rl.close();
      resolve();
    });
  });
}

function cleanImageUrl(raw, source) {
  const url = String(raw || '').trim();
  if (!url) return null;
  if (url.startsWith('http')) return url.split('?')[0];
  if (source === 'zepto') {
    return `https://cdn.zeptonow.com/production/${url.replace(/^\/+/, '').split('?')[0]}`;
  }
  return `https://cdn.grofers.com/${url.replace(/^\/+/, '').split('?')[0]}`;
}

function isValidProductImage(url) {
  if (!url) return false;
  if (!url.includes('zeptonow.com') && !url.includes('grofers.com') && !url.includes('blinkit.com')) return false;
  if (/icon|badge|logo|banner|offer|veg|non-veg|timer|rating|placeholder|sprite/i.test(url)) return false;
  return true;
}

function extractFromJson(node, source, found = []) {
  if (!node || typeof node !== 'object') return found;

  if (Array.isArray(node)) {
    for (const item of node) extractFromJson(item, source, found);
    return found;
  }

  const product = node.product || node;
  const variant = node.productVariant || node;
  const name = product.name || product.productName || node.display_name;

  const rawPrice =
    variant.discountedSellingPrice ||
    variant.sellingPrice ||
    node.sellingPrice ||
    node.price ||
    node.selling_price ||
    variant.mrp ||
    product.mrp;

  const imageArrays = [
    variant.images,
    product.images,
    node.sliding_images,
    node.images,
    node.asset_urls,
    node.product_images
  ];

  const collectedImages = [];
  for (const arr of imageArrays) {
    if (Array.isArray(arr)) {
      for (const entry of arr) {
        const val = typeof entry === 'string' ? entry : entry?.path || entry?.url || entry?.image_url;
        const normalized = cleanImageUrl(val, source);
        if (isValidProductImage(normalized)) collectedImages.push(normalized);
      }
    }
  }

  const singleFallbacks = [node.image_url, variant.image, product.image];
  for (const s of singleFallbacks) {
    const normalized = cleanImageUrl(s, source);
    if (isValidProductImage(normalized)) collectedImages.push(normalized);
  }

  if (name && rawPrice && collectedImages.length > 0) {
    const numPrice = Number(rawPrice);
    found.push({
      name: String(name).trim(),
      brand: String(product.brand || node.brand || node.brand_name || 'Local').trim(),
      unit: String(variant.formattedPacksize || variant.packsize || node.unit || node.pack_size || '1 pack').trim(),
      price: numPrice > 5000 ? +(numPrice / 100).toFixed(2) : +numPrice.toFixed(2),
      images: [...new Set(collectedImages)].slice(0, 4)
    });
  }

  for (const val of Object.values(node)) {
    if (val && typeof val === 'object') extractFromJson(val, source, found);
  }

  return found;
}

async function checkLoginGate(page) {
  const loginVisible = await page.evaluate(() => {
    return /enter phone number|continue with otp|verify otp|login to continue/i.test(document.body?.innerText || '');
  }).catch(() => false);

  if (loginVisible) {
    await waitForEnter('Login popup detected! Complete OTP login in browser first.');
  }
}

async function collectDetailLinks(page, selector, filterSubstr, maxCount) {
  const links = new Set();
  for (let i = 0; i < 4; i++) {
    const batch = await page.evaluate(({ sel, sub }) => {
      return Array.from(document.querySelectorAll(sel))
        .map((a) => a.href)
        .filter((href) => href && href.includes(sub));
    }, { sel: selector, sub: filterSubstr }).catch(() => []);

    for (const href of batch) {
      links.add(href.split('?')[0]);
      if (links.size >= maxCount) break;
    }
    if (links.size >= maxCount) break;
    await page.mouse.wheel(0, 1200);
    await sleep(1100);
  }
  return Array.from(links);
}

async function downloadImage(url, filenameBase, referer) {
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
        Referer: referer
      }
    });
    if (!res.ok) return null;

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.startsWith('image/')) return null;

    const ext = contentType.includes('webp') ? '.webp' : contentType.includes('png') ? '.png' : '.jpg';
    const filename = `${filenameBase}${ext}`;
    const buffer = Buffer.from(await res.arrayBuffer());
    if (buffer.length < 1500) return null;

    fs.writeFileSync(path.join(IMG_DIR, filename), buffer);
    return `/images/products/${filename}`;
  } catch {
    return null;
  }
}

async function scrapeDetailPage(page, detailUrl, source, capturedPool) {
  capturedPool.length = 0;
  await page.goto(detailUrl, { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
  await sleep(2200);
  await checkLoginGate(page);

  const domData = await page.evaluate(() => {
    const title = document.querySelector('h1')?.innerText?.trim() || '';
    const lines = (document.body?.innerText || '').split('\n').map((s) => s.trim()).filter(Boolean);
    const priceLine = lines.find((l) => /^₹\s?\d+/.test(l)) || '₹50';
    const price = parseFloat(priceLine.replace(/[^\d.]/g, '')) || 50;
    const unitLine = lines.find((l) => /^\d+(\.\d+)?\s?(g|kg|ml|l|pcs|pack|units)\b/i.test(l)) || '1 pack';

    const imgs = Array.from(document.querySelectorAll('img'))
      .map((img) => img.src?.split('?')[0])
      .filter((src) => src && (src.includes('zeptonow.com') || src.includes('grofers.com') || src.includes('blinkit.com')) && !/icon|badge|logo|banner|veg|sprite/i.test(src));

    return { title, price, unit: unitLine, imgs: [...new Set(imgs)].slice(0, 4) };
  }).catch(() => ({ title: '', price: 50, unit: '1 pack', imgs: [] }));

  const bestApi = capturedPool.sort((a, b) => b.images.length - a.images.length)[0];
  const name = (bestApi?.name || domData.title || '').trim();
  const brand = (bestApi?.brand || name.split(' ')[0] || 'Local').trim();
  const unit = (bestApi?.unit || domData.unit || '1 pack').trim();
  const price = bestApi?.price || domData.price || 50;
  const remoteImages = [...new Set([...(bestApi?.images || []), ...domData.imgs])].slice(0, 4);

  if (!name || remoteImages.length === 0) return null;
  return { name, brand, unit, price, remoteImages, source };
}

async function run() {
  const context = await chromium.launchPersistentContext(PROFILE_DIR, {
    headless: false,
    viewport: { width: 1366, height: 768 },
    geolocation: { latitude: 12.9654, longitude: 80.2461 },
    permissions: ['geolocation'],
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36'
  });

  const page = context.pages()[0] || await context.newPage();
  const capturedPool = [];

  page.on('response', async (response) => {
    const url = response.url();
    const contentType = response.headers()['content-type'] || '';
    if (!contentType.includes('application/json')) return;

    const source = url.includes('zepto') ? 'zepto' : (url.includes('blinkit') || url.includes('grofers')) ? 'blinkit' : null;
    if (!source) return;

    try {
      const json = await response.json();
      const parsed = extractFromJson(json, source);
      if (parsed.length > 0) capturedPool.push(...parsed);
    } catch {}
  });

  await page.goto('https://www.zeptonow.com/', { waitUntil: 'domcontentloaded', timeout: 45000 });
  await waitForEnter('Step 1: Set Perungudi (600096) & login on Zepto in browser.');

  const blinkitTab = await context.newPage();
  await blinkitTab.goto('https://blinkit.com/', { waitUntil: 'domcontentloaded', timeout: 45000 });
  await waitForEnter('Step 2: Set Perungudi (600096) & login on Blinkit tab in browser.');
  await blinkitTab.close();

  const allProducts = [];
  let globalCounter = 1;

  for (const cat of CATEGORIES) {
    const seenKeys = new Set();
    const categoryItems = [];

    const zeptoLinks = new Set();
    for (const q of cat.queries) {
      if (zeptoLinks.size >= 12) break;
      await page.goto(`https://www.zeptonow.com/search?query=${encodeURIComponent(q)}`, {
        waitUntil: 'domcontentloaded',
        timeout: 30000
      });
      await sleep(2200);
      await checkLoginGate(page);
      const links = await collectDetailLinks(page, 'a[href*="/pn/"]', '/pvid/', 12 - zeptoLinks.size);
      links.forEach((l) => zeptoLinks.add(l));
    }

    for (const link of zeptoLinks) {
      if (categoryItems.length >= 10) break;
      const item = await scrapeDetailPage(page, link, 'zepto', capturedPool);
      if (item) {
        const key = `${item.name.toLowerCase()}_${item.unit.toLowerCase()}`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          categoryItems.push(item);
        }
      }
    }

    const blinkitLinks = new Set();
    for (const q of cat.queries) {
      if (blinkitLinks.size >= 14) break;
      await page.goto(`https://blinkit.com/s/?q=${encodeURIComponent(q)}`, {
        waitUntil: 'domcontentloaded',
        timeout: 30000
      });
      await sleep(2200);
      await checkLoginGate(page);
      const links = await collectDetailLinks(page, 'a[href*="/prn/"]', '/prid/', 14 - blinkitLinks.size);
      links.forEach((l) => blinkitLinks.add(l));
    }

    for (const link of blinkitLinks) {
      if (categoryItems.length >= 20) break;
      const item = await scrapeDetailPage(page, link, 'blinkit', capturedPool);
      if (item) {
        const key = `${item.name.toLowerCase()}_${item.unit.toLowerCase()}`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          categoryItems.push(item);
        }
      }
    }

    let savedInCat = 0;
    for (const item of categoryItems.slice(0, 20)) {
      const referer = item.source === 'zepto' ? 'https://www.zeptonow.com/' : 'https://blinkit.com/';
      const localImages = [];

      for (let idx = 0; idx < item.remoteImages.length; idx++) {
        const savedPath = await downloadImage(
          item.remoteImages[idx],
          `${item.source}_${globalCounter}_${idx + 1}`,
          referer
        );
        if (savedPath) localImages.push(savedPath);
      }

      if (localImages.length > 0) {
        allProducts.push({
          name: item.name,
          brand: item.brand,
          category: cat.slug,
          unit: item.unit,
          price: item.price,
          imageUrl: localImages[0],
          images: localImages,
          inStock: true
        });
        globalCounter++;
        savedInCat++;
      }
    }

    console.log(`[${cat.name}] -> ${savedInCat} products saved (Zepto + Blinkit detail pages)`);
  }

  await context.close();

  const output = {
    categories: CATEGORIES.map(({ slug, name }) => ({ slug, name })),
    products: allProducts
  };

  fs.writeFileSync(path.join(__dirname, 'combined_seed_data.json'), JSON.stringify(output, null, 2));
  console.log(`\nDONE! Saved ${allProducts.length} products across ${CATEGORIES.length} categories to combined_seed_data.json`);
}

run();