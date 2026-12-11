import React, { useCallback, useEffect, useState } from 'react';
import {
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ShoppingBag,
  XCircle,
} from 'lucide-react-native';

import { FullPageLoader } from '@/components/ui/FullPageLoader';
import { APP_COLORS, APP_FONT_STYLES } from '@/constants/appTheme';
import { useAuthSession } from '@/context/AuthSessionContext';
import { AppLang } from '@/data/nambaKadaiUiData';
import {
  CustomerOrderRecord,
  OrderDetailsScreenView,
} from '@/screens/OrderDetailsScreenView';
import { OrderDto, ordersApi } from '@/services/apiClient';
import { useResponsive } from '@/utils/responsive';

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
};

function mapOrderDtoToRecord(dto: OrderDto): CustomerOrderRecord {
  const dateObj = new Date(dto.createdAt);
  const formattedDate = Number.isNaN(dateObj.getTime())
    ? dto.createdAt
    : dateObj.toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

  return {
    id: dto.orderNumber,
    status: dto.status === 'cancelled' ? 'cancelled' : 'delivered',
    placedAt: `Placed at ${formattedDate}`,
    arrivedIn: dto.arrivedIn && !dto.arrivedIn.includes('11') ? dto.arrivedIn : 'Fast Delivery',
    totalAmount: dto.totalAmount,
    itemTotal: dto.itemTotal,
    mrpTotal: dto.mrpTotal,
    promoDiscount: dto.promoDiscount,
    receiverName: dto.receiverName,
    receiverPhone: dto.receiverPhone,
    deliveryAddress: dto.deliveryAddress,
    items: dto.items.map((item) => ({
      productId: String(item.productId),
      name: item.productName,
      nameTa: item.productName,
      weight: item.unit,
      units: item.quantity,
      price: item.price,
      mrp: item.mrp,
      emoji: CATEGORY_EMOJI[item.category] || '🛒',
    })),
  };
}

interface OrdersScreenViewProps {
  lang?: AppLang;
  onBack: () => void;
  onOrderAgainItems?: (items: CustomerOrderRecord['items']) => void;
}

export function OrdersScreenView({
  lang = 'en',
  onBack,
  onOrderAgainItems,
}: OrdersScreenViewProps) {
  const { rs, rf, wp } = useResponsive();
  const { session } = useAuthSession();
  const [orders, setOrders] = useState<CustomerOrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] =
    useState<CustomerOrderRecord | null>(null);
  const [reorderedBanner, setReorderedBanner] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    if (!session?.token) {
      setOrders([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const rows = await ordersApi.listOrders();
      setOrders(rows.map(mapOrderDtoToRecord));
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [session?.token]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    if (selectedOrder) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [onBack, selectedOrder]);

  const handleOrderAgain = (order: CustomerOrderRecord) => {
    onOrderAgainItems?.(order.items);
    setSelectedOrder(null);
    setReorderedBanner(
      lang === 'ta'
        ? `${order.id} பொருட்கள் கூடையில் சேர்க்கப்பட்டன!`
        : `Items from ${order.id} added to your cart!`
    );
  };

  if (selectedOrder) {
    return (
      <OrderDetailsScreenView
        order={selectedOrder}
        lang={lang}
        onBack={() => setSelectedOrder(null)}
        onOrderAgain={handleOrderAgain}
      />
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.container}>
        {/* Top Bar */}
        <View style={[styles.topBar, { paddingHorizontal: wp(4), paddingVertical: rs(12) }]}>
          <Pressable
            style={[styles.backBtn, { width: rs(36), height: rs(36), borderRadius: rs(18) }]}
            onPress={onBack}
            hitSlop={8}>
            <ChevronLeft size={rs(20)} color={APP_COLORS.white} />
          </Pressable>
          <Text style={[styles.topTitle, { fontSize: rf(17) }]}>
            {lang === 'ta' ? 'எனது ஆர்டர்கள்' : 'Orders'}
          </Text>
        </View>

        {loading ? (
          <FullPageLoader
            message={lang === 'ta' ? 'ஆர்டர்கள் ஏற்றப்படுகின்றன...' : 'Loading orders...'}
          />
        ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            padding: wp(4),
            gap: rs(14),
            paddingBottom: rs(28),
            flexGrow: 1,
          }}>
          {Boolean(reorderedBanner) && (
            <View style={[styles.banner, { borderRadius: rs(12), padding: rs(11) }]}>
              <Text style={[styles.bannerText, { fontSize: rf(12.5) }]}>
                {reorderedBanner}
              </Text>
            </View>
          )}

          {orders.length === 0 ? (
            <View style={[styles.emptyWrap, { paddingVertical: rs(48), gap: rs(10) }]}>
              <View
                style={[
                  styles.emptyCircle,
                  { width: rs(68), height: rs(68), borderRadius: rs(34) },
                ]}>
                <ShoppingBag size={rs(30)} color={APP_COLORS.deepMaroon} />
              </View>
              <Text style={[styles.emptyTitle, { fontSize: rf(16) }]}>
                {lang === 'ta' ? 'ஆர்டர்கள் எதுவும் இல்லை' : 'No orders yet'}
              </Text>
              <Text style={[styles.emptySub, { fontSize: rf(12.5) }]}>
                {lang === 'ta'
                  ? 'நீங்கள் ஆர்டர் செய்தவுடன் உங்கள் ஆர்டர்கள் இங்கே தோன்றும்.'
                  : 'Your past and active grocery orders will appear here.'}
              </Text>
            </View>
          ) : (
            orders.map((order) => {
            const isDelivered = order.status === 'delivered';
            return (
              <Pressable
                key={order.id}
                style={[styles.orderCard, { borderRadius: rs(16) }]}
                onPress={() => setSelectedOrder(order)}>
                <View style={{ padding: rs(14), gap: rs(10) }}>
                  {/* Status + Price */}
                  <View style={styles.cardTopRow}>
                    <View style={styles.statusRow}>
                      <Text style={[styles.statusText, { fontSize: rf(14) }]}>
                        {isDelivered
                          ? lang === 'ta'
                            ? 'ஆர்டர் வழங்கப்பட்டது'
                            : 'Order delivered'
                          : lang === 'ta'
                            ? 'ஆர்டர் ரத்து செய்யப்பட்டது'
                            : 'Order cancelled'}
                      </Text>
                      {isDelivered ? (
                        <CheckCircle2 size={rs(16)} color="#16A34A" />
                      ) : (
                        <XCircle size={rs(16)} color="#94A3B8" />
                      )}
                    </View>

                    <View style={styles.priceLink}>
                      <Text style={[styles.amountText, { fontSize: rf(14) }]}>
                        ₹{order.totalAmount.toFixed(2)}
                      </Text>
                      <ChevronRight size={rs(16)} color="#64748B" />
                    </View>
                  </View>

                  <Text style={[styles.placedText, { fontSize: rf(11.5) }]}>
                    {order.placedAt}
                  </Text>

                  {/* Product Thumbnails */}
                  <View style={[styles.thumbsRow, { gap: rs(8) }]}>
                    {order.items.map((item) => (
                      <View
                        key={item.productId}
                        style={[
                          styles.thumbBox,
                          { width: rs(44), height: rs(44), borderRadius: rs(10) },
                        ]}>
                        <Text style={{ fontSize: rf(22) }}>{item.emoji}</Text>
                      </View>
                    ))}
                  </View>
                </View>

                <View style={styles.cardDivider} />

                <Pressable
                  style={({ pressed }) => [
                    styles.orderAgainRow,
                    { paddingVertical: rs(12) },
                    pressed && { opacity: 0.7 },
                  ]}
                  onPress={() => handleOrderAgain(order)}>
                  <Text style={[styles.orderAgainText, { fontSize: rf(13.5) }]}>
                    {lang === 'ta' ? 'மீண்டும் ஆர்டர் செய்' : 'Order Again'}
                  </Text>
                </Pressable>
              </Pressable>
            );
          })
          )}
        </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: APP_COLORS.deepMaroon,
  },
  container: {
    flex: 1,
    backgroundColor: APP_COLORS.ivory,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: APP_COLORS.deepMaroon,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
  },
  backBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.white,
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCircle: {
    backgroundColor: APP_COLORS.amberLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
  },
  emptySub: {
    color: APP_COLORS.textMuted,
    fontWeight: '600',
    textAlign: 'center',
  },
  banner: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#86EFAC',
  },
  bannerText: {
    color: '#166534',
    fontWeight: '800',
    textAlign: 'center',
  },
  orderCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusText: {
    ...APP_FONT_STYLES.heading,
    color: '#1E293B',
  },
  priceLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  amountText: {
    color: APP_COLORS.deepMaroon,
    fontWeight: '800',
  },
  placedText: {
    color: '#64748B',
    fontWeight: '500',
  },
  thumbsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  thumbBox: {
    backgroundColor: '#FEF9E7',
    borderWidth: 1,
    borderColor: 'rgba(107, 18, 24, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
  },
  orderAgainRow: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  orderAgainText: {
    color: APP_COLORS.deepMaroon,
    fontWeight: '800',
  },
});
