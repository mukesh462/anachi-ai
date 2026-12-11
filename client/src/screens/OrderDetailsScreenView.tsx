import React, { useEffect, useState } from 'react';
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
  Check,
  ChevronLeft,
  Copy,
  Download,
  MessageSquare,
  Receipt,
  Zap,
} from 'lucide-react-native';

import { APP_COLORS, APP_FONT_STYLES } from '@/constants/appTheme';
import { AppLang } from '@/data/nambaKadaiUiData';
import { useResponsive } from '@/utils/responsive';

export interface CustomerOrderItem {
  productId: string;
  name: string;
  nameTa: string;
  weight: string;
  units: number;
  price: number;
  mrp: number;
  emoji: string;
}

export interface CustomerOrderRecord {
  id: string;
  status: 'delivered' | 'cancelled';
  placedAt: string;
  arrivedIn: string;
  totalAmount: number;
  itemTotal: number;
  mrpTotal: number;
  promoDiscount: number;
  receiverName: string;
  receiverPhone: string;
  deliveryAddress: string;
  items: CustomerOrderItem[];
}

interface OrderDetailsScreenViewProps {
  order: CustomerOrderRecord;
  lang?: AppLang;
  onBack: () => void;
  onOrderAgain: (order: CustomerOrderRecord) => void;
}

export function OrderDetailsScreenView({
  order,
  lang = 'en',
  onBack,
  onOrderAgain,
}: OrderDetailsScreenViewProps) {
  const { rs, rf, wp } = useResponsive();
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [onBack]);

  const isDelivered = order.status === 'delivered';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.container}>
        {/* Top Bar */}
        <View style={[styles.topBar, { paddingHorizontal: wp(4), paddingVertical: rs(10) }]}>
          <Pressable
            style={[styles.circleBtn, { width: rs(36), height: rs(36), borderRadius: rs(18) }]}
            onPress={onBack}>
            <ChevronLeft size={rs(20)} color={APP_COLORS.deepMaroon} />
          </Pressable>

          <View style={{ flex: 1 }}>
            <Text style={[styles.headerOrderId, { fontSize: rf(14) }]} numberOfLines={1}>
              Order {order.id}
            </Text>
            <Text style={[styles.headerItemsCount, { fontSize: rf(11.5) }]}>
              {order.items.length} {order.items.length === 1 ? 'item' : 'items'}
            </Text>
          </View>

          <Pressable
            style={[styles.helpBtn, { paddingHorizontal: rs(12), paddingVertical: rs(7), borderRadius: rs(999) }]}
            onPress={() =>
              setNotice(
                lang === 'ta'
                  ? 'உதவி எண்: +91 98765 43210'
                  : 'Support Desk: +91 98765 43210'
              )
            }>
            <MessageSquare size={rs(14)} color={APP_COLORS.deepMaroon} />
            <Text style={[styles.helpBtnText, { fontSize: rf(12) }]}>
              {lang === 'ta' ? 'உதவி' : 'Get Help'}
            </Text>
          </Pressable>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            padding: wp(4),
            gap: rs(14),
            paddingBottom: rs(28),
          }}>
          {Boolean(notice) && (
            <View style={[styles.noticeCard, { borderRadius: rs(12), padding: rs(10) }]}>
              <Text style={[styles.noticeText, { fontSize: rf(12.5) }]}>{notice}</Text>
            </View>
          )}

          {/* Status Banner */}
          <View style={[styles.card, { borderRadius: rs(16), padding: rs(14) }]}>
            <View style={styles.statusRow}>
              <View style={styles.statusLeft}>
                <View
                  style={[
                    styles.statusIconBox,
                    {
                      width: rs(36),
                      height: rs(36),
                      borderRadius: rs(10),
                      backgroundColor: isDelivered ? '#DCFCE7' : '#FEE2E2',
                    },
                  ]}>
                  <Check size={rs(18)} color={isDelivered ? '#16A34A' : '#DC2626'} />
                </View>
                <Text style={[styles.statusTitle, { fontSize: rf(17) }]}>
                  {isDelivered
                    ? lang === 'ta'
                      ? 'வழங்கப்பட்டது'
                      : 'Delivered'
                    : lang === 'ta'
                      ? 'ரத்து செய்யப்பட்டது'
                      : 'Cancelled'}
                </Text>
              </View>

              {isDelivered && (
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.arrivedLabel, { fontSize: rf(11) }]}>
                    Arrived in
                  </Text>
                  <View style={styles.etaPill}>
                    <Zap size={rs(10)} color={APP_COLORS.deepMaroon} fill="#FACC15" />
                    <Text style={[styles.etaText, { fontSize: rf(11) }]}>
                      {order.arrivedIn}
                    </Text>
                  </View>
                </View>
              )}
            </View>
          </View>

          {/* Items in Order */}
          <View style={[styles.card, { borderRadius: rs(16), padding: rs(14), gap: rs(12) }]}>
            <Text style={[styles.sectionTitle, { fontSize: rf(14) }]}>
              {order.items.length} {order.items.length === 1 ? 'item' : 'items'} in order
            </Text>

            {order.items.map((item) => (
              <View key={item.productId} style={styles.itemRow}>
                <View style={[styles.itemThumb, { width: rs(46), height: rs(46), borderRadius: rs(10) }]}>
                  <Text style={{ fontSize: rf(24) }}>{item.emoji}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.itemName, { fontSize: rf(13.5) }]}>
                    {lang === 'ta' ? item.nameTa : item.name}
                  </Text>
                  <Text style={[styles.itemMeta, { fontSize: rf(11.5), marginTop: 2 }]}>
                    {item.weight} • {item.units} {item.units === 1 ? 'unit' : 'units'}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.itemPrice, { fontSize: rf(13.5) }]}>
                    ₹{item.price.toFixed(2)}
                  </Text>
                  {item.mrp > item.price && (
                    <Text style={[styles.itemMrp, { fontSize: rf(11) }]}>
                      ₹{item.mrp}
                    </Text>
                  )}
                </View>
              </View>
            ))}
          </View>

          {/* Bill Summary */}
          <View style={[styles.card, { borderRadius: rs(16), padding: rs(14), gap: rs(10) }]}>
            <View style={styles.billHeader}>
              <Receipt size={rs(16)} color={APP_COLORS.deepMaroon} />
              <Text style={[styles.sectionTitle, { fontSize: rf(14.5) }]}>
                {lang === 'ta' ? 'பில் சுருக்கம்' : 'Bill Summary'}
              </Text>
            </View>

            <View style={styles.billRow}>
              <Text style={[styles.billKey, { fontSize: rf(12.5) }]}>Item Total</Text>
              <View style={styles.billValGroup}>
                <Text style={[styles.billMrp, { fontSize: rf(12) }]}>
                  ₹{order.mrpTotal}
                </Text>
                <Text style={[styles.billVal, { fontSize: rf(13) }]}>
                  ₹{order.itemTotal}
                </Text>
              </View>
            </View>

            {order.promoDiscount > 0 && (
              <View style={styles.billRow}>
                <Text style={[styles.promoKey, { fontSize: rf(12.5) }]}>
                  Promo Voucher Applied
                </Text>
                <Text style={[styles.promoVal, { fontSize: rf(12.5) }]}>
                  -₹{order.promoDiscount.toFixed(2)}
                </Text>
              </View>
            )}

            <View style={styles.divider} />

            <View style={styles.billRow}>
              <Text style={[styles.totalBillKey, { fontSize: rf(14.5) }]}>
                Total Bill
              </Text>
              <Text style={[styles.totalBillVal, { fontSize: rf(15.5) }]}>
                ₹{order.totalAmount.toFixed(2)}
              </Text>
            </View>

            <Pressable
              style={[styles.invoiceBtn, { paddingVertical: rs(10), borderRadius: rs(10), marginTop: rs(4) }]}
              onPress={() =>
                setNotice(
                  lang === 'ta'
                    ? `விலைப்பட்டியல் ${order.id} தயாராக உள்ளது`
                    : `Invoice for ${order.id} ready`
                )
              }>
              <Download size={rs(15)} color={APP_COLORS.deepMaroon} />
              <Text style={[styles.invoiceBtnText, { fontSize: rf(12.5) }]}>
                Download Invoice / Credit Note
              </Text>
            </Pressable>
          </View>

          {/* Order Details */}
          <View style={[styles.card, { borderRadius: rs(16), padding: rs(14), gap: rs(10) }]}>
            <Text style={[styles.sectionTitle, { fontSize: rf(14.5) }]}>
              {lang === 'ta' ? 'ஆர்டர் விவரங்கள்' : 'Order Details'}
            </Text>

            <View>
              <Text style={[styles.detailLabel, { fontSize: rf(11.5) }]}>Order ID</Text>
              <View style={styles.copyRow}>
                <Text style={[styles.detailVal, { fontSize: rf(13) }]}>{order.id}</Text>
                <Copy size={rs(13)} color="#64748B" />
              </View>
            </View>

            <View>
              <Text style={[styles.detailLabel, { fontSize: rf(11.5) }]}>
                Receiver Details
              </Text>
              <Text style={[styles.detailVal, { fontSize: rf(13) }]}>
                {order.receiverName}, {order.receiverPhone}
              </Text>
            </View>

            <View>
              <Text style={[styles.detailLabel, { fontSize: rf(11.5) }]}>
                Delivery Address
              </Text>
              <Text style={[styles.detailVal, { fontSize: rf(13) }]}>
                {order.deliveryAddress}
              </Text>
            </View>
          </View>
        </ScrollView>

        {/* Bottom Order Again Button */}
        <View style={[styles.bottomBar, { padding: wp(4) }]}>
          <Pressable
            style={({ pressed }) => [
              styles.orderAgainBtn,
              { paddingVertical: rs(14), borderRadius: rs(12) },
              pressed && { opacity: 0.88 },
            ]}
            onPress={() => onOrderAgain(order)}>
            <Text style={[styles.orderAgainText, { fontSize: rf(15) }]}>
              {lang === 'ta' ? 'மீண்டும் ஆர்டர் செய்' : 'Order Again'}
            </Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: APP_COLORS.white,
  },
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  circleBtn: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerOrderId: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
  },
  headerItemsCount: {
    color: '#64748B',
    fontWeight: '600',
  },
  helpBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: 'rgba(107, 18, 24, 0.25)',
    backgroundColor: '#FFFDF7',
  },
  helpBtnText: {
    color: APP_COLORS.deepMaroon,
    fontWeight: '800',
  },
  noticeCard: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: 'rgba(107, 18, 24, 0.15)',
  },
  noticeText: {
    color: APP_COLORS.deepMaroon,
    fontWeight: '700',
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statusIconBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusTitle: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
  },
  arrivedLabel: {
    color: '#64748B',
    fontWeight: '600',
  },
  etaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginTop: 3,
  },
  etaText: {
    color: APP_COLORS.deepMaroon,
    fontWeight: '800',
  },
  sectionTitle: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  itemThumb: {
    backgroundColor: '#FEF9E7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemName: {
    color: '#1E293B',
    fontWeight: '700',
  },
  itemMeta: {
    color: '#64748B',
    fontWeight: '600',
  },
  itemPrice: {
    color: APP_COLORS.deepMaroon,
    fontWeight: '800',
  },
  itemMrp: {
    color: '#94A3B8',
    textDecorationLine: 'line-through',
  },
  billHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  billRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  billKey: {
    color: '#475569',
    fontWeight: '600',
  },
  billValGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  billMrp: {
    color: '#94A3B8',
    textDecorationLine: 'line-through',
  },
  billVal: {
    color: '#1E293B',
    fontWeight: '700',
  },
  promoKey: {
    color: '#16A34A',
    fontWeight: '700',
  },
  promoVal: {
    color: '#16A34A',
    fontWeight: '800',
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
  },
  totalBillKey: {
    color: APP_COLORS.deepMaroon,
    fontWeight: '900',
  },
  totalBillVal: {
    color: APP_COLORS.deepMaroon,
    fontWeight: '900',
  },
  invoiceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FEF3C7',
  },
  invoiceBtnText: {
    color: APP_COLORS.deepMaroon,
    fontWeight: '800',
  },
  detailLabel: {
    color: '#64748B',
    fontWeight: '600',
  },
  copyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  detailVal: {
    color: '#1E293B',
    fontWeight: '700',
    marginTop: 2,
  },
  bottomBar: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  orderAgainBtn: {
    backgroundColor: APP_COLORS.deepMaroon,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderAgainText: {
    color: '#FFFDF7',
    fontWeight: '900',
  },
});
