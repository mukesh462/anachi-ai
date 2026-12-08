export interface GroceryCatalogItem {
  id: string;
  nameEn: string;
  nameTa: string;
  aliases: string[];
  unit: string;
  price: number;
  emoji?: string;
  category?: string;
}

export const GROCERY_CATALOG: GroceryCatalogItem[] = [
  {
    id: 'aachi-chicken-masala',
    nameEn: 'Aachi Chicken Masala',
    nameTa: 'ஆச்சி சிக்கன் மசாலா',
    aliases: ['aachi chicken masala', 'chicken masala', 'aachi masala', 'masala'],
    unit: '100g',
    price: 24,
    emoji: '🍗',
    category: 'masala',
  },
  {
    id: 'marie-gold',
    nameEn: 'Marie Gold Biscuit',
    nameTa: 'மேரி கோல்ட் பிஸ்கட்',
    aliases: ['marie gold', 'marie', 'biscuit', 'biscuits', 'biskat'],
    unit: '150g',
    price: 25,
    emoji: '🍪',
    category: 'biscuits',
  },
  {
    id: 'good-day',
    nameEn: 'Britannia Good Day',
    nameTa: 'குட் டே பிஸ்கட்',
    aliases: ['good day', 'goodday', 'biscuit', 'biscuits'],
    unit: '100g',
    price: 20,
    emoji: '🥐',
    category: 'biscuits',
  },
  {
    id: 'bourbon',
    nameEn: 'Bourbon Chocolate',
    nameTa: 'போர்பன் பிஸ்கட்',
    aliases: ['bourbon', 'chocolate biscuit', 'biscuit', 'biscuits'],
    unit: '120g',
    price: 30,
    emoji: '🍫',
    category: 'biscuits',
  },
  {
    id: 'oreo',
    nameEn: 'Cadbury Oreo',
    nameTa: 'ஓரியோ பிஸ்கட்',
    aliases: ['oreo', 'cream biscuit', 'biscuit', 'biscuits'],
    unit: '120g',
    price: 35,
    emoji: '🍩',
    category: 'biscuits',
  },
  {
    id: 'ponni-rice',
    nameEn: 'Ponni Rice',
    nameTa: 'பொன்னி அரிசி',
    aliases: ['ponni', 'ponni arisi', 'arisi', 'ponni rice', 'rice'],
    unit: 'kg',
    price: 65,
  },
  {
    id: 'idli-rice',
    nameEn: 'Idli Rice',
    nameTa: 'இட்லி அரிசி',
    aliases: ['idli rice', 'idli arisi', 'idly rice', 'idly arisi'],
    unit: 'kg',
    price: 52,
  },
  {
    id: 'toor-dal',
    nameEn: 'Toor Dal',
    nameTa: 'துவரம் பருப்பு',
    aliases: ['toor dal', 'thuvaram paruppu', 'paruppu', 'thuvaram', 'dal'],
    unit: 'kg',
    price: 160,
  },
  {
    id: 'urad-dal',
    nameEn: 'Urad Dal',
    nameTa: 'உளுத்தம் பருப்பு',
    aliases: ['urad dal', 'ulundhu', 'ulutham paruppu', 'black gram'],
    unit: 'kg',
    price: 145,
  },
  {
    id: 'moong-dal',
    nameEn: 'Moong Dal',
    nameTa: 'பாசிப் பருப்பு',
    aliases: ['moong dal', 'pasi paruppu', 'paasi paruppu', 'payatham paruppu'],
    unit: 'kg',
    price: 130,
  },
  {
    id: 'sunflower-oil',
    nameEn: 'Sunflower Oil',
    nameTa: 'சூரியகாந்தி எண்ணெய்',
    aliases: ['sunflower oil', 'sunflower', 'oil', 'ennai', 'cooking oil'],
    unit: 'liter',
    price: 145,
  },
  {
    id: 'gingelly-oil',
    nameEn: 'Gingelly Oil',
    nameTa: 'நல்லெண்ணெய்',
    aliases: ['gingelly oil', 'sesame oil', 'nallennai', 'nalla ennai'],
    unit: 'liter',
    price: 340,
  },
  {
    id: 'sugar',
    nameEn: 'Sugar',
    nameTa: 'சர்க்கரை',
    aliases: ['sugar', 'sakkarai', 'sarkarai', 'cheeni'],
    unit: 'kg',
    price: 48,
  },
  {
    id: 'crystal-salt',
    nameEn: 'Crystal Salt',
    nameTa: 'கல் உப்பு',
    aliases: ['salt', 'crystal salt', 'kalluppu', 'uppu', 'kal uppu'],
    unit: 'kg',
    price: 22,
  },
  {
    id: 'mustard-seeds',
    nameEn: 'Mustard Seeds',
    nameTa: 'கடுகு',
    aliases: ['mustard', 'mustard seeds', 'kadugu'],
    unit: '100g',
    price: 20,
  },
  {
    id: 'tamarind',
    nameEn: 'Tamarind',
    nameTa: 'புளி',
    aliases: ['tamarind', 'puli'],
    unit: '500g',
    price: 85,
  },
  {
    id: 'cumin-seeds',
    nameEn: 'Cumin Seeds',
    nameTa: 'சீரகம்',
    aliases: ['cumin', 'cumin seeds', 'jeeragam', 'seeragam'],
    unit: '100g',
    price: 45,
  },
  {
    id: 'fenugreek',
    nameEn: 'Fenugreek Seeds',
    nameTa: 'வெந்தயம்',
    aliases: ['fenugreek', 'vendhayam', 'methi'],
    unit: '100g',
    price: 24,
  },
  {
    id: 'turmeric-powder',
    nameEn: 'Turmeric Powder',
    nameTa: 'மஞ்சள் தூள்',
    aliases: ['turmeric', 'turmeric powder', 'manjal thool', 'manjal'],
    unit: '100g',
    price: 35,
  },
  {
    id: 'chilli-powder',
    nameEn: 'Red Chilli Powder',
    nameTa: 'மிளகாய் தூள்',
    aliases: ['chilli powder', 'milagai thool', 'karam', 'red chilli'],
    unit: '200g',
    price: 68,
  },
  {
    id: 'coriander-powder',
    nameEn: 'Coriander Powder',
    nameTa: 'மல்லித் தூள்',
    aliases: ['coriander powder', 'malli thool', 'dhania powder'],
    unit: '200g',
    price: 55,
  },
  {
    id: 'sambar-powder',
    nameEn: 'Sambar Powder',
    nameTa: 'சாம்பார் பொடி',
    aliases: ['sambar powder', 'sambar podi'],
    unit: '200g',
    price: 75,
  },
  {
    id: 'rava',
    nameEn: 'Bombay Rava / Sooji',
    nameTa: 'ரவை',
    aliases: ['rava', 'ravai', 'sooji', 'suji', 'bombay rava'],
    unit: '500g',
    price: 38,
  },
  {
    id: 'filter-coffee',
    nameEn: 'Filter Coffee Powder',
    nameTa: 'பில்டர் காபி தூள்',
    aliases: ['coffee', 'filter coffee', 'coffee powder', 'kaapi thool'],
    unit: '200g',
    price: 120,
  },
  {
    id: 'nandini-milk',
    nameEn: 'Nandini Milk',
    nameTa: 'நந்தினி பால்',
    aliases: ['milk', 'paal', 'nandini', 'nandini milk', 'packet milk'],
    unit: 'packet',
    price: 28,
  },
];

export function findCatalogItem(
  itemId?: string,
  name?: string
): GroceryCatalogItem | undefined {
  if (itemId) {
    const byId = GROCERY_CATALOG.find((item) => item.id === itemId);
    if (byId) return byId;
  }
  if (name) {
    const q = name.trim().toLowerCase();
    return GROCERY_CATALOG.find(
      (item) =>
        item.nameEn.toLowerCase().includes(q) ||
        item.nameTa.toLowerCase().includes(q) ||
        item.aliases.some((alias) => q.includes(alias) || alias.includes(q))
    );
  }
  return undefined;
}
