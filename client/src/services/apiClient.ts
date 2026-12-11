import axios from 'axios';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { AppLang, UiCategory, UiProduct } from '@/data/nambaKadaiUiData';

function getExpoHostIp(): string | null {
  const hostUri =
    Constants.expoConfig?.hostUri ??
    (Constants.manifest2 as { extra?: { expoGo?: { debuggerHost?: string } } } | null)
      ?.extra?.expoGo?.debuggerHost ??
    null;

  if (!hostUri) return null;
  const host = hostUri.split(':')[0]?.trim();
  if (!host || host === 'localhost' || host === '127.0.0.1') {
    return null;
  }
  return host;
}

function resolveBaseUrl() {
  const configured = process.env.EXPO_PUBLIC_API_URL?.trim();
  const expoHostIp = getExpoHostIp();

  if (configured) {
    if (
      configured.includes('localhost') ||
      configured.includes('127.0.0.1')
    ) {
      if (expoHostIp) {
        return configured
          .replace('localhost', expoHostIp)
          .replace('127.0.0.1', expoHostIp);
      }
      if (Platform.OS === 'android') {
        return configured
          .replace('localhost', '10.0.2.2')
          .replace('127.0.0.1', '10.0.2.2');
      }
    }
    return configured;
  }

  if (expoHostIp) {
    return `http://${expoHostIp}:5000/api`;
  }

  return Platform.OS === 'android'
    ? 'http://10.0.2.2:5000/api'
    : 'http://localhost:5000/api';
}

export const API_BASE_URL = resolveBaseUrl();
if (__DEV__) {
  console.log('[API] Using baseURL:', API_BASE_URL);
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function setAuthToken(token: string | null) {
  if (token) {
    apiClient.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete apiClient.defaults.headers.common.Authorization;
  }
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const serverMsg = (error.response?.data as { message?: string } | undefined)?.message;
    if (serverMsg) return serverMsg;
  }
  return fallback;
}

export interface CustomerProfile {
  id: number;
  phone: string;
  countryCode: string;
  name: string | null;
  email: string | null;
  preferredLang: AppLang;
  isVerified: boolean;
  isActive: boolean;
  lastLoginAt: string | null;
}

export interface CustomerAddressDto {
  id: number;
  customerId: number;
  labelType: 'Home' | 'Work' | 'Others';
  customLabel: string | null;
  buildingType: string;
  completeAddress: string;
  buildingName: string | null;
  landmark: string | null;
  areaTitle: string | null;
  areaSubtitle: string | null;
  receiverName: string;
  receiverPhone: string;
  lat: number | null;
  lng: number | null;
  isDefault: boolean;
}

export interface ApiCategory {
  id: number;
  slug: string;
  nameEn: string;
  nameTa: string | null;
  imageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  productCount: number;
}

export interface ApiProduct {
  id: number;
  name: string;
  brand: string;
  category: string;
  unit: string;
  price: number;
  imageUrl: string;
  images: string[];
  barcode: string | null;
  inStock: boolean;
  categoryInfo?: {
    slug: string;
    nameEn: string;
    nameTa: string | null;
  };
}

export const authApi = {
  async sendOtp(phone: string, lang: AppLang) {
    const res = await apiClient.post<{
      success: boolean;
      data: {
        phone: string;
        lang: AppLang;
        expiresInSeconds: number;
        resendCooldownSeconds: number;
        demoOtp?: string;
      };
    }>('/auth/send-otp', { phone, lang });
    return res.data.data;
  },

  async resendOtp(phone: string, lang: AppLang) {
    const res = await apiClient.post<{
      success: boolean;
      data: {
        phone: string;
        lang: AppLang;
        expiresInSeconds: number;
        resendCooldownSeconds: number;
        demoOtp?: string;
      };
    }>('/auth/resend-otp', { phone, lang });
    return res.data.data;
  },

  async verifyOtp(phone: string, otp: string, lang: AppLang) {
    const res = await apiClient.post<{
      success: boolean;
      data: {
        token: string;
        customer: CustomerProfile;
        isNewUser: boolean;
      };
    }>('/auth/verify-otp', { phone, otp, lang });
    return res.data.data;
  },

  async getMe() {
    const res = await apiClient.get<{
      success: boolean;
      data: { customer: CustomerProfile };
    }>('/auth/me');
    return res.data.data.customer;
  },

  async logout() {
    await apiClient.post('/auth/logout');
  },
};

export const customerApi = {
  async getProfile() {
    const res = await apiClient.get<{
      success: boolean;
      data: { customer: CustomerProfile; addressCount: number };
    }>('/customers/me');
    return res.data.data;
  },

  async updateProfile(payload: {
    name?: string;
    email?: string | null;
    preferredLang?: AppLang;
  }) {
    const res = await apiClient.put<{
      success: boolean;
      data: { customer: CustomerProfile };
    }>('/customers/me', payload);
    return res.data.data.customer;
  },

  async updateLanguage(lang: AppLang) {
    const res = await apiClient.patch<{
      success: boolean;
      data: { customer: CustomerProfile };
    }>('/customers/me/language', { lang });
    return res.data.data.customer;
  },

  async deleteAccount() {
    await apiClient.delete('/customers/me');
  },

  async listAddresses() {
    const res = await apiClient.get<{
      success: boolean;
      data: { addresses: CustomerAddressDto[] };
    }>('/customers/me/addresses');
    return res.data.data.addresses;
  },

  async createAddress(payload: Omit<CustomerAddressDto, 'id' | 'customerId' | 'isDefault'> & { isDefault?: boolean }) {
    const res = await apiClient.post<{
      success: boolean;
      data: { address: CustomerAddressDto };
    }>('/customers/me/addresses', payload);
    return res.data.data.address;
  },

  async updateAddress(
    id: number,
    payload: Partial<Omit<CustomerAddressDto, 'id' | 'customerId'>>
  ) {
    const res = await apiClient.put<{
      success: boolean;
      data: { address: CustomerAddressDto };
    }>(`/customers/me/addresses/${id}`, payload);
    return res.data.data.address;
  },

  async setDefaultAddress(id: number) {
    const res = await apiClient.patch<{
      success: boolean;
      data: { address: CustomerAddressDto };
    }>(`/customers/me/addresses/${id}/default`);
    return res.data.data.address;
  },

  async deleteAddress(id: number) {
    await apiClient.delete(`/customers/me/addresses/${id}`);
  },
};

export interface HomePromoBanner {
  badgeEn: string;
  badgeTa: string;
  titleEn: string;
  titleTa: string;
  subtitleEn: string;
  subtitleTa: string;
}

export interface HomeProductSection {
  slug: string;
  titleEn: string;
  titleTa: string;
  items: ApiProduct[];
}

export interface HomeFeedResponse {
  promoBanner: HomePromoBanner;
  categories: ApiCategory[];
  bestSellers: ApiProduct[];
  sections: HomeProductSection[];
}

const CATEGORY_EMOJI_MAP: Record<string, { emoji: string; bg: string; target: UiCategory['target'] }> = {
  vegetables: { emoji: '🥬', bg: '#DCFCE7', target: 'vegfruits' },
  fruits: { emoji: '🍎', bg: '#FEE2E2', target: 'vegfruits' },
  dairy: { emoji: '🥛', bg: '#E0F2FE', target: 'dairy' },
  masala: { emoji: '🌶️', bg: '#FEF3C7', target: 'masala' },
  rice: { emoji: '🌾', bg: '#FEF9E7', target: 'rice' },
  dals: { emoji: '🫘', bg: '#FEF3C7', target: 'rice' },
  oil: { emoji: '🌻', bg: '#FEF9C3', target: 'masala' },
  biscuits: { emoji: '🍪', bg: '#FCE7F3', target: 'bestseller' },
  beverages: { emoji: '☕', bg: '#F3E8FF', target: 'bestseller' },
};

export function mapApiProductToUiProduct(p: ApiProduct): UiProduct {
  const catMeta = CATEGORY_EMOJI_MAP[p.category] ?? {
    emoji: '🛒',
    bg: '#FEF3C7',
    target: 'bestseller' as const,
  };
  const price = Math.round(Number(p.price) || 0);
  const mrp = Math.max(price, Math.round(price * 1.15));

  const rawImgs =
    Array.isArray(p.images) && p.images.length > 0 ? p.images : [p.imageUrl];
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

  return {
    id: String(p.id),
    ta: p.name,
    en: p.name,
    weightTa: p.unit,
    weightEn: p.unit,
    price,
    mrp,
    emoji: catMeta.emoji,
    imageUrl: finalImages[0] || p.imageUrl,
    images: finalImages,
    brand: p.brand,
    categorySlug: p.category,
    inStock: p.inStock,
  };
}

export function mapApiCategoryToUiCategory(cat: ApiCategory): UiCategory {
  const catMeta = CATEGORY_EMOJI_MAP[cat.slug] ?? {
    emoji: '🛍️',
    bg: '#FEF3C7',
    target: 'bestseller' as const,
  };
  return {
    id: String(cat.id),
    slug: cat.slug,
    ta: cat.nameTa || cat.nameEn,
    en: cat.nameEn,
    emoji: catMeta.emoji,
    imageUrl: cat.imageUrl || undefined,
    target: catMeta.target,
    bg: catMeta.bg,
  };
}

export const catalogApi = {
  async getHomeFeed() {
    const res = await apiClient.get<{
      success: boolean;
      data: HomeFeedResponse;
    }>('/home');
    return res.data.data;
  },

  async listCategories() {
    const res = await apiClient.get<{
      success: boolean;
      data: { categories: ApiCategory[] };
    }>('/categories');
    return res.data.data.categories;
  },

  async listProducts(params?: {
    category?: string;
    search?: string;
    inStock?: boolean;
    page?: number;
    limit?: number;
  }) {
    const res = await apiClient.get<{
      success: boolean;
      data: {
        products: ApiProduct[];
        pagination: {
          page: number;
          limit: number;
          total: number;
          totalPages: number;
        };
      };
    }>('/products', { params });
    return res.data.data;
  },

  async getProductById(id: number) {
    const res = await apiClient.get<{
      success: boolean;
      data: { product: ApiProduct };
    }>(`/products/${id}`);
    return res.data.data.product;
  },
};

export interface OrderItemDto {
  id: number;
  productId: number;
  productName: string;
  unit: string;
  category: string;
  quantity: number;
  price: number;
  mrp: number;
  imageUrl: string | null;
}

export interface OrderDto {
  id: number;
  orderNumber: string;
  customerId: number;
  status: 'placed' | 'packed' | 'out_for_delivery' | 'delivered' | 'cancelled';
  itemTotal: number;
  mrpTotal: number;
  handlingFee: number;
  promoDiscount: number;
  totalAmount: number;
  receiverName: string;
  receiverPhone: string;
  deliveryAddress: string;
  arrivedIn: string;
  createdAt: string;
  items: OrderItemDto[];
}

export const ordersApi = {
  async listOrders() {
    const res = await apiClient.get<{
      success: boolean;
      data: { orders: OrderDto[] };
    }>('/orders');
    return res.data.data.orders;
  },

  async createOrder(payload: {
    items: Array<{ productId: number; quantity: number }>;
    receiverName: string;
    receiverPhone: string;
    deliveryAddress: string;
    promoDiscount?: number;
  }) {
    const res = await apiClient.post<{
      success: boolean;
      data: { order: OrderDto };
    }>('/orders', payload);
    return res.data.data.order;
  },
};

export interface AiCartItemDto {
  id: number;
  productId: number;
  quantity: number;
  lineTotal: number;
  product: ApiProduct | null;
}

export interface AiCartDto {
  items: AiCartItemDto[];
  itemCount: number;
  itemTotal: number;
}

export interface AiPaginationDto {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
}

export interface AiUiStateDto {
  mode?:
    | 'welcome'
    | 'listening'
    | 'single_product'
    | 'category_grid'
    | 'alternatives'
    | 'cart'
    | 'address'
    | 'summary';
  displayMode:
    | 'welcome'
    | 'listening'
    | 'single_product'
    | 'category_grid'
    | 'alternatives'
    | 'cart'
    | 'address'
    | 'summary';
  product?: ApiProduct | null;
  quantity?: number;
  totalAmount?: number;
  products?: ApiProduct[];
  brand?: string;
  pagination?: AiPaginationDto;
  requestedItem?: string;
  cart?: AiCartDto;
  addresses?: CustomerAddressDto[];
  address?: CustomerAddressDto;
  defaultAddress?: CustomerAddressDto | null;
  addressPromptMode?: 'none' | 'single_default' | 'multiple';
  order?: OrderDto;
  deliveryAddress?: CustomerAddressDto;
}

export interface AiSessionConfigDto {
  openingGreeting: string;
  errorFallback: string;
  keepMicActive: boolean;
  systemInstruction: string;
  tools: Array<Record<string, unknown>>;
}

export interface AiToolExecutionDto {
  ok: boolean;
  toolName: string;
  result?: Record<string, unknown>;
  uiState?: AiUiStateDto;
  error?: string;
  fallbackReply?: string;
}

export const annachiAiApi = {
  async getSessionConfig() {
    const res = await apiClient.get<{
      success: boolean;
      data: AiSessionConfigDto;
    }>('/ai/session-config');
    return res.data.data;
  },

  async runTool(toolName: string, args: Record<string, unknown> = {}) {
    const res = await apiClient.post<{
      success: boolean;
      message?: string;
      data: AiToolExecutionDto;
    }>(`/ai/tools/${encodeURIComponent(toolName)}`, args);
    return res.data;
  },

  async getCart() {
    const res = await apiClient.get<{
      success: boolean;
      data: { cart: AiCartDto };
    }>('/ai/cart');
    return res.data.data.cart;
  },

  async addToCart(productId: number, quantity = 1) {
    const res = await apiClient.post<{
      success: boolean;
      data: { cart: AiCartDto };
    }>('/ai/cart', { productId, quantity });
    return res.data.data.cart;
  },

  async updateCartItem(productId: number, quantity: number) {
    const res = await apiClient.patch<{
      success: boolean;
      data: { cart: AiCartDto };
    }>(`/ai/cart/${productId}`, { quantity });
    return res.data.data.cart;
  },

  async clearCart() {
    const res = await apiClient.delete<{
      success: boolean;
      data: { cart: AiCartDto };
    }>('/ai/cart');
    return res.data.data.cart;
  },
};
