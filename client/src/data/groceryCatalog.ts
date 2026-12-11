export interface GroceryCatalogItem {
  id: string;
  nameEn: string;
  nameTa: string;
  aliases: string[];
  unit: string;
  price: number;
  imageUrl?: string;
  emoji?: string;
  category?: string;
}
