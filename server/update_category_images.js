require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { v2: cloudinary } = require('cloudinary');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
  console.error('Missing CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, or CLOUDINARY_API_SECRET in .env');
  process.exit(1);
}

const PUBLIC_DIR = path.join(__dirname, 'public');
const SEED_FILE = path.join(__dirname, 'combined_seed_data.json');
const CACHE_FILE = path.join(__dirname, '.cloudinary_upload_cache.json');

// Resume support: ஏற்கனவே upload ஆன files-ஐ cache-ல வச்சுக்கும்
let uploadCache = {};
if (fs.existsSync(CACHE_FILE)) {
  try {
    uploadCache = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf-8'));
  } catch {
    uploadCache = {};
  }
}

function saveCache() {
  fs.writeFileSync(CACHE_FILE, JSON.stringify(uploadCache, null, 2));
}

async function uploadLocalAsset(relativePath, folderName) {
  if (!relativePath) return null;
  if (relativePath.startsWith('http://') || relativePath.startsWith('https://')) {
    return relativePath;
  }

  if (uploadCache[relativePath]) {
    return uploadCache[relativePath];
  }

  const cleanRel = relativePath.replace(/^\/+/, '');
  const diskPath = path.join(PUBLIC_DIR, cleanRel);

  if (!fs.existsSync(diskPath)) {
    console.warn(`File missing on disk, skipping: ${diskPath}`);
    return relativePath;
  }

  const publicId = path.parse(cleanRel).name;

  const result = await cloudinary.uploader.upload(diskPath, {
    folder: `nambakadai/${folderName}`,
    public_id: publicId,
    overwrite: true,
    resource_type: 'image',
  });

  uploadCache[relativePath] = result.secure_url;
  return result.secure_url;
}

async function processInBatches(items, batchSize, workerFn) {
  for (let i = 0; i < items.length; i += batchSize) {
    const chunk = items.slice(i, i + batchSize);
    await Promise.all(chunk.map(workerFn));
    saveCache();
  }
}

async function run() {
  if (!fs.existsSync(SEED_FILE)) {
    console.error('combined_seed_data.json not found in server folder.');
    process.exit(1);
  }

  const seedData = JSON.parse(fs.readFileSync(SEED_FILE, 'utf-8'));
  const categories = seedData.categories || [];
  const products = seedData.products || [];

  console.log(`Uploading images for ${categories.length} categories & ${products.length} products to Cloudinary...`);

  // 1. Upload Category Images (5 at a time)
  await processInBatches(categories, 5, async (cat) => {
    const imgKey = ['imageUrl', 'image', 'icon', 'thumbnail'].find((k) => cat[k]);
    if (imgKey && cat[imgKey]) {
      const folder = cat[imgKey].includes('/categories/') ? 'categories' : 'thumbnails';
      const cloudUrl = await uploadLocalAsset(cat[imgKey], folder);
      cat[imgKey] = cloudUrl;
      if (!cat.imageUrl) cat.imageUrl = cloudUrl;
    }
  });
  console.log(`Categories uploaded (${categories.length}/${categories.length}).`);

  // 2. Upload Product Thumbnails + Full HD Gallery Images (4 products at a time)
  let doneProducts = 0;
  await processInBatches(products, 4, async (prod) => {
    if (prod.imageUrl) {
      const thumbFolder = prod.imageUrl.includes('/thumbnails/') ? 'thumbnails' : 'products';
      prod.imageUrl = await uploadLocalAsset(prod.imageUrl, thumbFolder);
    }

    if (Array.isArray(prod.images) && prod.images.length > 0) {
      const uploadedGallery = [];
      for (const imgPath of prod.images) {
        const url = await uploadLocalAsset(imgPath, 'products');
        if (url) uploadedGallery.push(url);
      }
      prod.images = uploadedGallery;
    }

    doneProducts++;
    if (doneProducts % 25 === 0 || doneProducts === products.length) {
      console.log(`Products uploaded: ${doneProducts}/${products.length}`);
    }
  });

  fs.writeFileSync(SEED_FILE, JSON.stringify({ categories, products }, null, 2));
  console.log('\nDONE! All Cloudinary URLs saved into combined_seed_data.json');
}

run().catch((err) => {
  console.error('Cloudinary upload failed:', err);
  process.exit(1);
});