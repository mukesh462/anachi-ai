import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { UiProduct } from '@/data/nambaKadaiUiData';
import {
  annachiAiApi,
  ApiCategory,
  ApiProduct,
  catalogApi,
  mapApiProductToUiProduct,
} from '@/services/apiClient';

export type UserRole = 'CUSTOMER' | 'OWNER';

export type OrderStatus =
  | 'PENDING'
  | 'PACKED'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED';

export type PaymentMethod = 'COD' | 'UPI';

export interface Product {
  id: string;
  name: string;
  tamilName: string;
  aliases: string[];
  category: string;
  price: number;
  unit: string;
  stock: number;
  lowStockThreshold: number;
  emoji: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  quantity: number;
  unit: string;
  price: number;
}

export interface Order {
  id: string;
  customerName: string;
  items: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  createdAt: string;
}

export interface CustomerCredit {
  id: string;
  name: string;
  phone: string;
  khataBalance: number;
  lastOrderDate: string;
}

interface StoreContextValue {
  role: UserRole;
  setRole: (role: UserRole) => void;
  products: Product[];
  apiCategories: ApiCategory[];
  apiProducts: ApiProduct[];
  uiProducts: UiProduct[];
  catalogLoading: boolean;
  refreshCatalog: () => Promise<void>;
  cart: CartItem[];
  orders: Order[];
  customers: CustomerCredit[];
  cartTotal: number;
  cartItemCount: number;
  addToCart: (productId: string, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  placeOrder: (customerName: string, paymentMethod: PaymentMethod) => Order | null;
  adjustStock: (productId: string, delta: number) => void;
  advanceOrderStatus: (orderId: string) => Order | null;
  setOrderStatusByCustomer: (
    customerName: string,
    status: OrderStatus
  ) => Order | null;
  settleCustomerBalance: (customerId: string, amount?: number) => void;
}

const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'ponni-rice',
    name: 'Ponni Rice',
    tamilName: 'பொன்னி அரிசி',
    aliases: ['ponni', 'ponni arisi', 'arisi', 'ponni rice', 'rice'],
    category: 'Rice & Grains',
    price: 65,
    unit: 'kg',
    stock: 120,
    lowStockThreshold: 30,
    emoji: '🌾',
  },
  {
    id: 'thuvaram-paruppu',
    name: 'Thuvaram Paruppu',
    tamilName: 'துவரம் பருப்பு',
    aliases: ['thuvaram', 'paruppu', 'toor dal', 'dal', 'thuvaram paruppu'],
    category: 'Pulses & Dal',
    price: 160,
    unit: 'kg',
    stock: 45,
    lowStockThreshold: 15,
    emoji: '🥣',
  },
  {
    id: 'sunflower-oil',
    name: 'Sunflower Oil',
    tamilName: 'சூரியகாந்தி எண்ணெய்',
    aliases: ['sunflower', 'oil', 'sunflower oil', 'ennai', 'yennai'],
    category: 'Cooking Oil',
    price: 145,
    unit: 'liter',
    stock: 30,
    lowStockThreshold: 30,
    emoji: '🌻',
  },
  {
    id: 'sakkarai',
    name: 'Sakkarai / Sugar',
    tamilName: 'சர்க்கரை',
    aliases: ['sakkarai', 'sugar', 'cheeni', 'sarkarai'],
    category: 'Essentials',
    price: 48,
    unit: 'kg',
    stock: 80,
    lowStockThreshold: 20,
    emoji: '🍚',
  },
  {
    id: 'idli-rice',
    name: 'Idli Rice',
    tamilName: 'இட்லி அரிசி',
    aliases: ['idli rice', 'idli arisi', 'idly rice', 'idly arisi'],
    category: 'Rice & Grains',
    price: 52,
    unit: 'kg',
    stock: 90,
    lowStockThreshold: 25,
    emoji: '🫓',
  },
  {
    id: 'nandini-milk',
    name: 'Nandini Milk',
    tamilName: 'நந்தினி பால்',
    aliases: ['nandini', 'milk', 'paal', 'nandini milk', 'packet'],
    category: 'Dairy',
    price: 28,
    unit: 'packet',
    stock: 25,
    lowStockThreshold: 30,
    emoji: '🥛',
  },
];

const INITIAL_ORDERS: Order[] = [
  {
    id: 'ORD-101',
    customerName: 'Ramesh',
    items: [
      { productId: 'ponni-rice', name: 'Ponni Rice', quantity: 5, unit: 'kg', price: 65 },
      { productId: 'thuvaram-paruppu', name: 'Thuvaram Paruppu', quantity: 1, unit: 'kg', price: 160 },
    ],
    totalAmount: 485,
    status: 'PENDING',
    paymentMethod: 'COD',
    createdAt: '10:15 AM',
  },
  {
    id: 'ORD-102',
    customerName: 'Karthik',
    items: [
      { productId: 'sunflower-oil', name: 'Sunflower Oil', quantity: 2, unit: 'liter', price: 145 },
      { productId: 'sakkarai', name: 'Sakkarai / Sugar', quantity: 2, unit: 'kg', price: 48 },
    ],
    totalAmount: 386,
    status: 'PACKED',
    paymentMethod: 'UPI',
    createdAt: '11:05 AM',
  },
  {
    id: 'ORD-103',
    customerName: 'Priya',
    items: [
      { productId: 'idli-rice', name: 'Idli Rice', quantity: 3, unit: 'kg', price: 52 },
      { productId: 'nandini-milk', name: 'Nandini Milk', quantity: 2, unit: 'packet', price: 28 },
    ],
    totalAmount: 212,
    status: 'OUT_FOR_DELIVERY',
    paymentMethod: 'UPI',
    createdAt: '11:40 AM',
  },
];

const INITIAL_CUSTOMERS: CustomerCredit[] = [
  {
    id: 'cust-1',
    name: 'Ramesh',
    phone: '+91 98401 22310',
    khataBalance: 350,
    lastOrderDate: 'Today, 10:15 AM',
  },
  {
    id: 'cust-2',
    name: 'Karthik',
    phone: '+91 98409 77412',
    khataBalance: 720,
    lastOrderDate: 'Today, 11:05 AM',
  },
  {
    id: 'cust-3',
    name: 'Priya',
    phone: '+91 97908 44190',
    khataBalance: 150,
    lastOrderDate: 'Today, 11:40 AM',
  },
];

const ORDER_FLOW: OrderStatus[] = [
  'PENDING',
  'PACKED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
];

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [role, setRole] = useState<UserRole>('CUSTOMER');
  const [products, setProducts] = useState<Product[]>([]);
  const [apiCategories, setApiCategories] = useState<ApiCategory[]>([]);
  const [apiProducts, setApiProducts] = useState<ApiProduct[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<CustomerCredit[]>([]);

  const uiProducts = useMemo(
    () => apiProducts.map(mapApiProductToUiProduct),
    [apiProducts]
  );

  const refreshCatalog = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const [categoriesRes, productsRes] = await Promise.all([
        catalogApi.listCategories(),
        catalogApi.listProducts({ limit: 300 }),
      ]);
      setApiCategories(categoriesRes);
      setApiProducts(productsRes.products);
      if (productsRes.products.length > 0) {
        setProducts(
          productsRes.products.map((item) => ({
            id: String(item.id),
            name: item.name,
            tamilName: item.name,
            aliases: [
              item.name.toLowerCase(),
              item.brand.toLowerCase(),
              item.category.toLowerCase(),
            ],
            category: item.categoryInfo?.nameEn || item.category,
            price: item.price,
            unit: item.unit,
            stock: item.inStock ? 50 : 0,
            lowStockThreshold: 10,
            emoji: '🛒',
          }))
        );
      }
    } catch (err) {
      console.warn('Could not load catalog from backend, using local fallback:', err);
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const serverCart = await annachiAiApi.getCart();
      if (Array.isArray(serverCart.items)) {
        setCart(
          serverCart.items.map((item) => ({
            productId: String(item.productId),
            quantity: item.quantity,
          }))
        );
      }
    } catch {
      // User may not be authenticated yet; keep local cart
    }
  }, []);

  useEffect(() => {
    void refreshCatalog();
    void refreshCart();
  }, [refreshCatalog, refreshCart]);

  const cartTotal = useMemo(() => {
    return cart.reduce((sum, item) => {
      const product = products.find((p) => p.id === item.productId);
      return sum + (product ? product.price * item.quantity : 0);
    }, 0);
  }, [cart, products]);

  const cartItemCount = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.quantity, 0);
  }, [cart]);

  const addToCart = (productId: string, quantity = 1) => {
    if (quantity <= 0) return;
    setCart((prev) => {
      const existing = prev.find((item) => item.productId === productId);
      if (existing) {
        return prev.map((item) =>
          item.productId === productId
            ? { ...item, quantity: Number((item.quantity + quantity).toFixed(2)) }
            : item
        );
      }
      return [...prev, { productId, quantity: Number(quantity.toFixed(2)) }];
    });
    const numericId = Number(productId);
    if (Number.isFinite(numericId) && numericId > 0) {
      void annachiAiApi.addToCart(numericId, Math.round(quantity)).catch(() => {});
    }
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
    const numericId = Number(productId);
    if (Number.isFinite(numericId) && numericId > 0) {
      void annachiAiApi.updateCartItem(numericId, 0).catch(() => {});
    }
  };

  const updateCartQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.productId === productId
          ? { ...item, quantity: Number(quantity.toFixed(2)) }
          : item
      )
    );
    const numericId = Number(productId);
    if (Number.isFinite(numericId) && numericId > 0) {
      void annachiAiApi.updateCartItem(numericId, Math.round(quantity)).catch(() => {});
    }
  };

  const clearCart = () => {
    setCart([]);
    void annachiAiApi.clearCart().catch(() => {});
  };

  const placeOrder = (
    customerName: string,
    paymentMethod: PaymentMethod
  ): Order | null => {
    if (cart.length === 0) return null;

    const orderItems: OrderItem[] = [];
    for (const item of cart) {
      const product = products.find((p) => p.id === item.productId);
      if (product) {
        orderItems.push({
          productId: product.id,
          name: product.name,
          quantity: item.quantity,
          unit: product.unit,
          price: product.price,
        });
      }
    }

    if (orderItems.length === 0) return null;

    const totalAmount = orderItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    const now = new Date();
    const timeLabel = now.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    const newOrder: Order = {
      id: `ORD-${101 + orders.length}`,
      customerName: customerName.trim() || 'Walk-in Customer',
      items: orderItems,
      totalAmount: Math.round(totalAmount),
      status: 'PENDING',
      paymentMethod,
      createdAt: timeLabel,
    };

    setOrders((prev) => [newOrder, ...prev]);

    // Deduct ordered quantities from inventory
    setProducts((prev) =>
      prev.map((product) => {
        const ordered = orderItems.find((i) => i.productId === product.id);
        if (!ordered) return product;
        return {
          ...product,
          stock: Math.max(0, Number((product.stock - ordered.quantity).toFixed(2))),
        };
      })
    );

    setCart([]);
    return newOrder;
  };

  const adjustStock = (productId: string, delta: number) => {
    setProducts((prev) =>
      prev.map((p) =>
        p.id === productId
          ? { ...p, stock: Math.max(0, Number((p.stock + delta).toFixed(2))) }
          : p
      )
    );
  };

  const advanceOrderStatus = (orderId: string): Order | null => {
    let updated: Order | null = null;
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order;
        const currentIdx = ORDER_FLOW.indexOf(order.status);
        const nextStatus =
          currentIdx < ORDER_FLOW.length - 1
            ? ORDER_FLOW[currentIdx + 1]
            : order.status;
        updated = { ...order, status: nextStatus };
        return updated;
      })
    );
    return updated;
  };

  const setOrderStatusByCustomer = (
    customerName: string,
    status: OrderStatus
  ): Order | null => {
    const targetLower = customerName.trim().toLowerCase();
    let updated: Order | null = null;
    setOrders((prev) =>
      prev.map((order) => {
        if (!updated && order.customerName.toLowerCase().includes(targetLower)) {
          updated = { ...order, status };
          return updated;
        }
        return order;
      })
    );
    return updated;
  };

  const settleCustomerBalance = (customerId: string, amount?: number) => {
    setCustomers((prev) =>
      prev.map((c) => {
        if (c.id !== customerId) return c;
        const nextBalance =
          amount !== undefined ? Math.max(0, c.khataBalance - amount) : 0;
        return { ...c, khataBalance: nextBalance };
      })
    );
  };

  return (
    <StoreContext.Provider
      value={{
        role,
        setRole,
        products,
        apiCategories,
        apiProducts,
        uiProducts,
        catalogLoading,
        refreshCatalog,
        cart,
        orders,
        customers,
        cartTotal,
        cartItemCount,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        placeOrder,
        adjustStock,
        advanceOrderStatus,
        setOrderStatusByCustomer,
        settleCustomerBalance,
      }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
