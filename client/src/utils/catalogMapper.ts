import { UiCategory, UiProduct } from '@/data/nambaKadaiUiData';
import { ApiProduct } from '@/services/apiClient';

const CATEGORY_EMOJI: Record<string, string> = {
  vegetables: '🍅',
  fruits: '🍎',
  dals: '🥣',
  rice: '🌾',
  dairy: '🥛',
  masala: '🌶️',
  oil: '🌻',
  biscuits: '🍪',
  beverages: '🥤',
  'ice-cream': '🍨',
  'personal-care': '🧼',
};

export function mapApiProductToUiProduct(item: ApiProduct): UiProduct {
  const price = Number(item.price) || 0;
  const rawImgs =
    Array.isArray(item.images) && item.images.length > 0
      ? item.images
      : [item.imageUrl];
  const hdImgs = rawImgs.filter((url) => {
    const lower = String(url || '').toLowerCase();
    return (
      Boolean(lower) &&
      !lower.includes('/thumbnails/') &&
      !lower.includes('thumb_') &&
      !lower.endsWith('.svg')
    );
  });
  const finalImages = hdImgs.length > 0 ? hdImgs : rawImgs.filter(Boolean);
  const primaryImage = finalImages[0] || item.imageUrl;

  return {
    id: String(item.id),
    ta: item.name,
    en: item.name,
    weightTa: item.unit,
    weightEn: item.unit,
    price,
    mrp: Math.round(price * 1.15),
    emoji: CATEGORY_EMOJI[item.category] || '🛒',
    imageUrl: primaryImage,
    images: finalImages,
    brand: item.brand,
    categorySlug: item.category,
    inStock: item.inStock,
  };
}

export function buildHomeSectionsFromApi(
  apiProducts: ApiProduct[]
): Record<UiCategory['target'], UiProduct[]> {
  if (!apiProducts || apiProducts.length === 0) {
    return {
      bestseller: [],
      rice: [],
      dairy: [],
      masala: [],
      vegfruits: [],
    };
  }

  const mapped = apiProducts.map(mapApiProductToUiProduct);

  const bySlug = (slugs: string[]) =>
    mapped.filter((p) => p.categorySlug && slugs.includes(p.categorySlug));

  return {
    bestseller: mapped.slice(0, 12),
    rice: bySlug(['rice', 'dals']),
    dairy: bySlug(['dairy', 'ice-cream']),
    masala: bySlug(['masala', 'oil']),
    vegfruits: bySlug(['vegetables', 'fruits']),
  };
}
