require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { PrismaMariaDb } = require('@prisma/adapter-mariadb');
const { PrismaClient } = require('@prisma/client');

const adapter = new PrismaMariaDb(process.env.DATABASE_URL);
const prisma = new PrismaClient({ adapter });

async function main() {
  const filePath = path.join(__dirname, '..', 'combined_seed_data.json');
  const { categories, products } = JSON.parse(fs.readFileSync(filePath, 'utf-8'));

  for (const cat of categories) {
    const resolvedImage = cat.imageUrl || cat.image || null;
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        nameEn: cat.nameEn || cat.name,
        ...(cat.nameTa ? { nameTa: cat.nameTa } : {}),
        ...(resolvedImage ? { imageUrl: resolvedImage } : {}),
      },
      create: {
        slug: cat.slug,
        nameEn: cat.nameEn || cat.name,
        nameTa: cat.nameTa || null,
        imageUrl: resolvedImage,
      },
    });
  }

  // பழைய local path rows இருந்தா clear பண்ணிட்டு fresh-ஆ seed பண்றோம்
  await prisma.product.deleteMany({});
  await prisma.$executeRawUnsafe('ALTER TABLE products AUTO_INCREMENT = 1');

  const records = products.map((p) => ({
    name: p.name.slice(0, 255),
    brand: (p.brand || 'Local').slice(0, 120),
    category: p.category,
    unit: (p.unit || '1 pack').slice(0, 50),
    price: p.price,
    imageUrl: p.imageUrl,
    images: Array.isArray(p.images) ? p.images : [p.imageUrl],
    inStock: p.inStock ?? true,
  }));

  const result = await prisma.product.createMany({
    data: records,
    skipDuplicates: true,
  });

  console.log(`Seeded ${categories.length} categories and ${result.count} products with Cloudinary URLs into MySQL.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });