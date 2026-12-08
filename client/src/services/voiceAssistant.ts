import {
  CustomerCredit,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  UserRole,
} from '@/context/StoreContext';

export interface VoiceAction {
  type:
    | 'ADD_TO_CART'
    | 'REMOVE_FROM_CART'
    | 'CLEAR_CART'
    | 'PLACE_ORDER'
    | 'ADJUST_STOCK'
    | 'UPDATE_ORDER_STATUS'
    | 'QUERY_BALANCE'
    | 'NONE';
  productId?: string;
  quantity?: number;
  paymentMethod?: PaymentMethod;
  customerName?: string;
  orderStatus?: OrderStatus;
}

export interface VoiceAssistantResponse {
  reply: string;
  actions: VoiceAction[];
  source: 'gemini' | 'fallback';
  fallbackReason?: string;
}

const TAMIL_NUMBERS: Record<string, number> = {
  kaal: 0.25,
  ara: 0.5,
  arai: 0.5,
  half: 0.5,
  mukkaal: 0.75,
  oru: 1,
  onnu: 1,
  one: 1,
  rendu: 2,
  irandu: 2,
  two: 2,
  moonu: 3,
  moondru: 3,
  three: 3,
  naalu: 4,
  naanku: 4,
  four: 4,
  anju: 5,
  aindhu: 5,
  five: 5,
  aaru: 6,
  six: 6,
  ezhu: 7,
  seven: 7,
  ettu: 8,
  eight: 8,
  ombadhu: 9,
  nine: 9,
  pathu: 10,
  ten: 10,
  irupadhu: 20,
  muppadhu: 30,
  naarpadhu: 40,
  aimbadhu: 50,
};

function findMatchingProduct(segment: string, products: Product[]): Product | null {
  const lower = segment.toLowerCase();
  let bestMatch: { product: Product; score: number } | null = null;

  for (const product of products) {
    const candidates = [
      product.name.toLowerCase(),
      product.tamilName.toLowerCase(),
      ...product.aliases.map((a) => a.toLowerCase()),
    ];
    for (const alias of candidates) {
      if (lower.includes(alias)) {
        const score = alias.length;
        if (!bestMatch || score > bestMatch.score) {
          bestMatch = { product, score };
        }
      }
    }
  }
  return bestMatch ? bestMatch.product : null;
}

function extractQuantity(segment: string, defaultQty = 1): number {
  const lower = segment.toLowerCase();
  const numMatch = lower.match(/(\d+(?:\.\d+)?)/);
  if (numMatch) {
    const parsed = parseFloat(numMatch[1]);
    if (!Number.isNaN(parsed) && parsed > 0) return parsed;
  }

  for (const [word, value] of Object.entries(TAMIL_NUMBERS)) {
    const regex = new RegExp(`\\b${word}\\b`, 'i');
    if (regex.test(lower)) {
      return value;
    }
  }
  return defaultQty;
}

function detectOrderStatus(text: string): OrderStatus | null {
  const lower = text.toLowerCase();
  if (lower.includes('deliver')) return 'DELIVERED';
  if (lower.includes('out for') || lower.includes('dispatch') || lower.includes('anuppu')) {
    return 'OUT_FOR_DELIVERY';
  }
  if (lower.includes('pack')) return 'PACKED';
  if (lower.includes('pend')) return 'PENDING';
  return null;
}

export function parseCommandFallback(
  transcript: string,
  role: UserRole,
  products: Product[],
  orders: Order[],
  customers: CustomerCredit[],
  cartCount: number,
  cartTotal: number
): VoiceAssistantResponse {
  const lower = transcript.toLowerCase().trim();

  if (role === 'CUSTOMER') {
    // 1. Place order
    if (
      lower.includes('order') &&
      (lower.includes('place') ||
        lower.includes('podu') ||
        lower.includes('confirm') ||
        lower.includes('pannu') ||
        lower.includes('cod') ||
        lower.includes('upi'))
    ) {
      if (cartCount === 0) {
        return {
          reply:
            'Unga cart ippo kaaliya irukku! Modhalla edhavadhu items cart-la add pannunga.',
          actions: [{ type: 'NONE' }],
          source: 'fallback',
        };
      }
      const paymentMethod: PaymentMethod = lower.includes('upi') ? 'UPI' : 'COD';
      return {
        reply: `Super! ₹${cartTotal} worth order-a ${paymentMethod} moolama place panniten. Seekiram pack panni anuppurom!`,
        actions: [{ type: 'PLACE_ORDER', paymentMethod }],
        source: 'fallback',
      };
    }

    // 2. Clear cart
    if (lower.includes('clear') && lower.includes('cart')) {
      return {
        reply: 'Sari, unga cart-a full-a clear panniten.',
        actions: [{ type: 'CLEAR_CART' }],
        source: 'fallback',
      };
    }

    // 3. Remove item from cart
    if (
      lower.includes('remove') ||
      lower.includes('delete') ||
      lower.includes('vendaam') ||
      lower.includes('eduthudu') ||
      lower.includes('neekku')
    ) {
      const product = findMatchingProduct(lower, products);
      if (product) {
        return {
          reply: `Sari, ${product.name} (${product.tamilName}) unga cart-la irundhu remove panniten.`,
          actions: [{ type: 'REMOVE_FROM_CART', productId: product.id }],
          source: 'fallback',
        };
      }
      return {
        reply: 'Endha porul-a cart-la irundhu remove pannanum nu konjam தெளிவா sollunga.',
        actions: [{ type: 'NONE' }],
        source: 'fallback',
      };
    }

    // 4. Add one or more items (split by comma / and / 'um')
    const segments = lower
      .split(/,| and | apram | appuram |\band\b/i)
      .map((s) => s.trim())
      .filter(Boolean);

    const addActions: VoiceAction[] = [];
    const addedLabels: string[] = [];

    for (const seg of segments) {
      const product = findMatchingProduct(seg, products);
      if (product) {
        const qty = extractQuantity(seg, 1);
        addActions.push({
          type: 'ADD_TO_CART',
          productId: product.id,
          quantity: qty,
        });
        addedLabels.push(`${qty} ${product.unit} ${product.name}`);
      }
    }

    if (addActions.length > 0) {
      return {
        reply: `Kandippa! ${addedLabels.join(' & ')} unga cart-la add panniten. Vera edhavadhu venuma?`,
        actions: addActions,
        source: 'fallback',
      };
    }

    // 5. Cart / price query
    if (lower.includes('total') || lower.includes('cart') || lower.includes('evlo')) {
      return {
        reply: `Ippo unga cart-la ${cartCount} item(s) irukku, total ₹${cartTotal}. Order place pannalama?`,
        actions: [{ type: 'NONE' }],
        source: 'fallback',
      };
    }

    return {
      reply:
        'Puriyalaenga. Udhaaranathukku "Rendu kilo ponni arisi cart-la podu" illana "COD-la order place pannu" nu sollunga.',
      actions: [{ type: 'NONE' }],
      source: 'fallback',
    };
  }

  // OWNER ROLE
  // 1. Check customer khata/balance
  if (
    lower.includes('balance') ||
    lower.includes('khata') ||
    lower.includes('kaasu') ||
    lower.includes('evlo')
  ) {
    const matchedCustomer = customers.find((c) =>
      lower.includes(c.name.toLowerCase())
    );
    if (matchedCustomer) {
      return {
        reply: `${matchedCustomer.name} khata balance ippo ₹${matchedCustomer.khataBalance} irukku (Last order: ${matchedCustomer.lastOrderDate}).`,
        actions: [
          { type: 'QUERY_BALANCE', customerName: matchedCustomer.name },
        ],
        source: 'fallback',
      };
    }
    const totalBalance = customers.reduce((s, c) => s + c.khataBalance, 0);
    const breakdown = customers
      .map((c) => `${c.name}: ₹${c.khataBalance}`)
      .join(', ');
    return {
      reply: `Total pending khata balance ₹${totalBalance} (${breakdown}).`,
      actions: [{ type: 'QUERY_BALANCE' }],
      source: 'fallback',
    };
  }

  // 2. Update order status
  const status = detectOrderStatus(lower);
  if (status || lower.includes('order')) {
    const matchedOrder = orders.find((o) =>
      lower.includes(o.customerName.toLowerCase())
    );
    if (matchedOrder && status) {
      const statusLabel = status.replace(/_/g, ' ');
      return {
        reply: `Done! ${matchedOrder.customerName} order (${matchedOrder.id}) status-a ${statusLabel} nu maathiten.`,
        actions: [
          {
            type: 'UPDATE_ORDER_STATUS',
            customerName: matchedOrder.customerName,
            orderStatus: status,
          },
        ],
        source: 'fallback',
      };
    }
  }

  // 3. Adjust stock
  const stockProduct = findMatchingProduct(lower, products);
  if (stockProduct) {
    const qty = extractQuantity(lower, 10);
    const isReduce =
      lower.includes('reduce') ||
      lower.includes('kammi') ||
      lower.includes('minus') ||
      lower.includes('remove');
    const delta = isReduce ? -qty : qty;
    const nextStock = Math.max(0, stockProduct.stock + delta);
    return {
      reply: `Update aayiduchu! ${stockProduct.name} stock ${isReduce ? 'kammi panni' : `${qty} ${stockProduct.unit} add panni`} ippo ${nextStock} ${stockProduct.unit} irukku.`,
      actions: [
        {
          type: 'ADJUST_STOCK',
          productId: stockProduct.id,
          quantity: delta,
        },
      ],
      source: 'fallback',
    };
  }

  // 4. Low stock query
  if (lower.includes('low') || lower.includes('stock')) {
    const lowItems = products.filter((p) => p.stock <= p.lowStockThreshold);
    if (lowItems.length === 0) {
      return {
        reply: 'Ellaa porulum nalla stock-la irukku! Low stock alert edhuvum illa.',
        actions: [{ type: 'NONE' }],
        source: 'fallback',
      };
    }
    const list = lowItems
      .map((p) => `${p.name} (${p.stock} ${p.unit})`)
      .join(', ');
    return {
      reply: `Low stock alert: ${list}. Seekiram stock add pannunga!`,
      actions: [{ type: 'NONE' }],
      source: 'fallback',
    };
  }

  return {
    reply:
      'Puriyalaenga. Udhaaranathukku "Ponni arisi stock 50 kilo add pannu" illana "Ramesh order packed nu maathu" nu sollunga.',
    actions: [{ type: 'NONE' }],
    source: 'fallback',
  };
}

export async function processVoiceCommand(params: {
  transcript: string;
  role: UserRole;
  products: Product[];
  orders: Order[];
  customers: CustomerCredit[];
  cartCount: number;
  cartTotal: number;
  apiKey?: string;
}): Promise<VoiceAssistantResponse> {
  const {
    transcript,
    role,
    products,
    orders,
    customers,
    cartCount,
    cartTotal,
    apiKey,
  } = params;

  const geminiKey =
    apiKey?.trim() || process.env.EXPO_PUBLIC_GEMINI_API_KEY?.trim() || '';
console.log(geminiKey,"fefefe")
  if (!geminiKey) {
    return {
      ...parseCommandFallback(
        transcript,
        role,
        products,
        orders,
        customers,
        cartCount,
        cartTotal
      ),
      fallbackReason: 'No API key (restart with npx expo start -c)',
    };
  }

  const systemPrompt = `You are Anachi Kadai's friendly Tamil/Tanglish grocery store AI assistant.
Active role: ${role}
Products JSON: ${JSON.stringify(
    products.map((p) => ({
      id: p.id,
      name: p.name,
      tamilName: p.tamilName,
      unit: p.unit,
      price: p.price,
      stock: p.stock,
    }))
  )}
Orders JSON: ${JSON.stringify(
    orders.map((o) => ({
      id: o.id,
      customerName: o.customerName,
      status: o.status,
      totalAmount: o.totalAmount,
    }))
  )}
Customers JSON: ${JSON.stringify(
    customers.map((c) => ({ name: c.name, khataBalance: c.khataBalance }))
  )}
Cart summary: ${cartCount} items, total Rs.${cartTotal}.

Return ONLY valid JSON matching:
{
  "reply": "natural friendly Tanglish response",
  "actions": [
    {
      "type": "ADD_TO_CART" | "REMOVE_FROM_CART" | "CLEAR_CART" | "PLACE_ORDER" | "ADJUST_STOCK" | "UPDATE_ORDER_STATUS" | "QUERY_BALANCE" | "NONE",
      "productId": "optional product id",
      "quantity": 1,
      "paymentMethod": "COD" | "UPI",
      "customerName": "optional customer name",
      "orderStatus": "PENDING" | "PACKED" | "OUT_FOR_DELIVERY" | "DELIVERED"
    }
  ]
}
User said: "${transcript}"`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(
      geminiKey
    )}`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: systemPrompt }],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.2,
        },
      }),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!response.ok) {
      const errBody = await response.text().catch(() => '');
      throw new Error(`HTTP ${response.status} ${errBody.slice(0, 80)}`);
    }

    const data = await response.json();
    const rawText: string | undefined =
      data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (rawText) {
      const parsed = JSON.parse(rawText);
      if (
        parsed &&
        typeof parsed.reply === 'string' &&
        Array.isArray(parsed.actions)
      ) {
        return {
          reply: parsed.reply,
          actions: parsed.actions,
          source: 'gemini',
        };
      }
    }
    throw new Error('Unexpected Gemini response format');
  } catch (err) {
    clearTimeout(timeout);
    const reason =
      err instanceof Error ? err.message : 'Gemini request failed';
    return {
      ...parseCommandFallback(
        transcript,
        role,
        products,
        orders,
        customers,
        cartCount,
        cartTotal
      ),
      fallbackReason: reason,
    };
  }
}
