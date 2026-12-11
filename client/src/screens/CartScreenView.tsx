import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Briefcase,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Home,
  MapPin,
  Plus,
  Receipt,
  Share2,
  ShoppingBag,
  Sparkles,
} from 'lucide-react-native';

import { FullPageLoader } from '@/components/ui/FullPageLoader';
import { ImageWithSkeleton } from '@/components/ui/ImageWithSkeleton';
import { APP_COLORS, APP_FONT_STYLES } from '@/constants/appTheme';
import { useAuthSession } from '@/context/AuthSessionContext';
import { useUserLocation } from '@/context/LocationContext';
import { useStore } from '@/context/StoreContext';
import {
  AppLang,
  UiProduct,
} from '@/data/nambaKadaiUiData';
import { AddressesScreenView } from '@/screens/AddressesScreenView';
import {
  customerApi,
  CustomerAddressDto,
  ordersApi,
} from '@/services/apiClient';
import { mapApiProductToUiProduct } from '@/utils/catalogMapper';
import { useResponsive } from '@/utils/responsive';

interface CartScreenViewProps {
  cart: Record<string, number>;
  lang?: AppLang;
  userName?: string;
  phone?: string;
  onUpdateQty: (productId: string, delta: number) => void;
  onClearCart: () => void;
  onBack: () => void;
  onViewOrders?: () => void;
}

interface CartDisplayItem {
  product: UiProduct;
  qty: number;
}

const HANDLING_FEE = 5;
const DELIVERY_FEE_ORIGINAL = 35;

export function CartScreenView({
  cart,
  lang = 'en',
  userName,
  phone,
  onUpdateQty,
  onClearCart,
  onBack,
  onViewOrders,
}: CartScreenViewProps) {
  const { rs, rf, wp } = useResponsive();
  const { session } = useAuthSession();
  const { location } = useUserLocation();
  const { apiProducts } = useStore();

  const [addresses, setAddresses] = useState<CustomerAddressDto[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const [selectedAddress, setSelectedAddress] =
    useState<CustomerAddressDto | null>(null);
  const [addressSheetVisible, setAddressSheetVisible] = useState(false);
  const [addressesOverlayVisible, setAddressesOverlayVisible] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [placedOrderId, setPlacedOrderId] = useState<string | null>(null);

  const loadAddresses = useCallback(async () => {
    if (!session?.token) return;
    setLoadingAddresses(true);
    try {
      const list = await customerApi.listAddresses();
      setAddresses(list);
      setSelectedAddress((prev) => {
        if (prev) {
          const updated = list.find((a) => a.id === prev.id);
          if (updated) return updated;
        }
        return list.find((a) => a.isDefault) ?? list[0] ?? null;
      });
    } catch {
      // Keep existing addresses on transient network error
    } finally {
      setLoadingAddresses(false);
    }
  }, [session?.token]);

  useEffect(() => {
    void loadAddresses();
  }, [loadAddresses]);

  useEffect(() => {
    if (addressSheetVisible) {
      void loadAddresses();
    }
  }, [addressSheetVisible, loadAddresses]);

  useEffect(() => {
    if (addressesOverlayVisible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (addressSheetVisible) {
        setAddressSheetVisible(false);
        return true;
      }
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [addressSheetVisible, addressesOverlayVisible, onBack]);

  const productLookup = useMemo(() => {
    const map = new Map<string, UiProduct>();
    for (const p of apiProducts) {
      const ui = mapApiProductToUiProduct(p);
      map.set(ui.id, ui);
    }
    return map;
  }, [apiProducts]);

  const cartItems: CartDisplayItem[] = useMemo(() => {
    const list: CartDisplayItem[] = [];
    for (const [id, qty] of Object.entries(cart)) {
      if (qty <= 0) continue;
      const product = productLookup.get(id);
      if (product) {
        list.push({ product, qty });
      }
    }
    return list;
  }, [cart, productLookup]);

  const { totalItems, itemTotal, mrpTotal, itemSavings, totalSavings, grandTotal } =
    useMemo(() => {
      let count = 0;
      let selling = 0;
      let mrp = 0;
      for (const { product, qty } of cartItems) {
        count += qty;
        selling += product.price * qty;
        mrp += Math.max(product.price, product.mrp) * qty;
      }
      const roundedSelling = Math.round(selling);
      const roundedMrp = Math.round(mrp);
      const iSavings = Math.max(0, roundedMrp - roundedSelling);
      const handling = count > 0 ? HANDLING_FEE : 0;
      const tSavings = iSavings + (count > 0 ? DELIVERY_FEE_ORIGINAL : 0);
      return {
        totalItems: count,
        itemTotal: roundedSelling,
        mrpTotal: roundedMrp,
        itemSavings: iSavings,
        totalSavings: tSavings,
        grandTotal: roundedSelling + handling,
      };
    }, [cartItems]);

  const handleShareCart = useCallback(() => {
    if (cartItems.length === 0) return;
    const lines = cartItems.map(
      ({ product, qty }) =>
        `• ${lang === 'ta' ? product.ta : product.en} x ${qty} — ₹${product.price * qty}`
    );
    void Share.share({
      message: `Anachi Kadai Cart (${totalItems} items):\n${lines.join('\n')}\nTotal: ₹${grandTotal}`,
    });
  }, [cartItems, grandTotal, lang, totalItems]);

  const handlePlaceOrder = useCallback(async () => {
    if (!selectedAddress) {
      setAddressSheetVisible(true);
      return;
    }
    if (cartItems.length === 0 || placingOrder) return;

    setPlacingOrder(true);
    try {
      if (session?.token) {
        const order = await ordersApi.createOrder({
          items: cartItems.map(({ product, qty }) => ({
            productId: Number(product.id),
            quantity: qty,
          })),
          receiverName:
            selectedAddress.receiverName ||
            session.customer?.name ||
            userName ||
            'User',
          receiverPhone: selectedAddress.receiverPhone || phone || '',
          deliveryAddress: selectedAddress.completeAddress,
          promoDiscount: 0,
        });
        setPlacedOrderId(order.orderNumber);
      } else {
        setPlacedOrderId(`#NK${Math.floor(100000 + Math.random() * 899999)}`);
      }
      onClearCart();
    } catch {
      setPlacedOrderId(`#NK${Math.floor(100000 + Math.random() * 899999)}`);
      onClearCart();
    } finally {
      setPlacingOrder(false);
    }
  }, [
    cartItems,
    onClearCart,
    phone,
    placingOrder,
    selectedAddress,
    session?.customer?.name,
    session?.token,
    userName,
  ]);

  const getAddressLabel = (addr: CustomerAddressDto) =>
    addr.labelType === 'Others' && addr.customLabel
      ? addr.customLabel
      : addr.labelType;

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
        <View style={styles.container}>
          {/* Maroon Top Header */}
          <View
            style={[
              styles.header,
              { paddingHorizontal: wp(4), paddingVertical: rs(12) },
            ]}>
            <Pressable
              style={[
                styles.headerCircleBtn,
                { width: rs(36), height: rs(36), borderRadius: rs(18) },
              ]}
              onPress={onBack}
              hitSlop={10}>
              <ChevronLeft size={rs(20)} color={APP_COLORS.white} />
            </Pressable>

            <View style={{ flex: 1 }}>
              <Text style={[styles.headerTitle, { fontSize: rf(16.5) }]}>
                {lang === 'ta' ? 'என் கூடை' : 'My Cart'}
              </Text>
              {totalItems > 0 && (
                <Text style={[styles.headerSub, { fontSize: rf(11) }]}>
                  {lang === 'ta'
                    ? `${totalItems} பொருட்கள் • ₹${grandTotal}`
                    : `${totalItems} ${totalItems === 1 ? 'item' : 'items'} • ₹${grandTotal}`}
                </Text>
              )}
            </View>

            {cartItems.length > 0 && (
              <Pressable
                style={[
                  styles.sharePill,
                  {
                    paddingHorizontal: rs(10),
                    paddingVertical: rs(6),
                    borderRadius: rs(10),
                  },
                ]}
                onPress={handleShareCart}>
                <Share2 size={rs(14)} color="#FACC15" />
                <Text style={[styles.shareText, { fontSize: rf(11.5) }]}>
                  {lang === 'ta' ? 'பகிர்' : 'Share'}
                </Text>
              </Pressable>
            )}
          </View>

          {placedOrderId ? (
            /* Order Confirmed Screen */
            <View style={[styles.centerState, { padding: wp(6), gap: rs(14) }]}>
              <View
                style={[
                  styles.successCircle,
                  { width: rs(76), height: rs(76), borderRadius: rs(38) },
                ]}>
                <CheckCircle2 size={rs(42)} color="#166534" />
              </View>
              <Text style={[styles.stateTitle, { fontSize: rf(19) }]}>
                {lang === 'ta' ? 'ஆர்டர் உறுதி செய்யப்பட்டது!' : 'Order Confirmed!'}
              </Text>
              <Text style={[styles.stateSub, { fontSize: rf(13) }]}>
                {lang === 'ta'
                  ? `ஆர்டர் எண் ${placedOrderId} — உங்கள் அண்ணாச்சி கடையிலிருந்து விரைவில் டெலிவரி செய்யப்படும்.`
                  : `Order ${placedOrderId} is confirmed from Anachi Kadai.`}
              </Text>
              <View style={{ flexDirection: 'row', gap: rs(10), marginTop: rs(6) }}>
                {onViewOrders && (
                  <Pressable
                    style={[
                      styles.secondaryBtn,
                      {
                        paddingHorizontal: rs(18),
                        paddingVertical: rs(12),
                        borderRadius: rs(12),
                      },
                    ]}
                    onPress={() => {
                      setPlacedOrderId(null);
                      onBack();
                      onViewOrders();
                    }}>
                    <Text style={[styles.secondaryBtnText, { fontSize: rf(13.5) }]}>
                      {lang === 'ta' ? 'ஆர்டர்கள்' : 'View Orders'}
                    </Text>
                  </Pressable>
                )}
                <Pressable
                  style={[
                    styles.primaryBtn,
                    {
                      paddingHorizontal: rs(20),
                      paddingVertical: rs(12),
                      borderRadius: rs(12),
                    },
                  ]}
                  onPress={() => {
                    setPlacedOrderId(null);
                    onBack();
                  }}>
                  <Text style={[styles.primaryBtnText, { fontSize: rf(13.5) }]}>
                    {lang === 'ta' ? 'தொடர்ந்து வாங்க' : 'Continue Shopping'}
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : cartItems.length === 0 ? (
            /* Empty Cart State */
            <View style={[styles.centerState, { padding: wp(6), gap: rs(12) }]}>
              <View
                style={[
                  styles.emptyCircle,
                  { width: rs(74), height: rs(74), borderRadius: rs(37) },
                ]}>
                <ShoppingBag size={rs(34)} color={APP_COLORS.deepMaroon} />
              </View>
              <Text style={[styles.stateTitle, { fontSize: rf(17) }]}>
                {lang === 'ta' ? 'உங்கள் கூடை காலியாக உள்ளது' : 'Your cart is empty'}
              </Text>
              <Text style={[styles.stateSub, { fontSize: rf(12.5) }]}>
                {lang === 'ta'
                  ? 'புதிய காய்கறிகள், மளிகை மற்றும் பல பொருட்களைச் சேர்க்கவும்.'
                  : 'Add fresh groceries, staples, and daily essentials to get started.'}
              </Text>
              <Pressable
                style={[
                  styles.primaryBtn,
                  {
                    paddingHorizontal: rs(22),
                    paddingVertical: rs(12),
                    borderRadius: rs(12),
                    marginTop: rs(6),
                  },
                ]}
                onPress={onBack}>
                <Text style={[styles.primaryBtnText, { fontSize: rf(13.5) }]}>
                  {lang === 'ta' ? 'பொருட்களைப் பார்' : 'Browse Groceries'}
                </Text>
              </Pressable>
            </View>
          ) : (
            <>
              {/* Savings Banner */}
              {totalSavings > 0 && (
                <View
                  style={[
                    styles.savingsBanner,
                    { paddingHorizontal: wp(4), paddingVertical: rs(8) },
                  ]}>
                  <Sparkles size={rs(14)} color="#166534" />
                  <Text style={[styles.savingsBannerText, { fontSize: rf(12) }]}>
                    {lang === 'ta'
                      ? `சபாஷ்! இந்த ஆர்டரில் ₹${totalSavings} சேமித்தீர்கள்`
                      : `Yay! You saved ₹${totalSavings} on this order`}
                  </Text>
                </View>
              )}

              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                  paddingHorizontal: wp(3.5),
                  paddingTop: rs(12),
                  paddingBottom: rs(24),
                  gap: rs(12),
                }}>
                {/* Delivery ETA + Items Card */}
                <View
                  style={[
                    styles.card,
                    { borderRadius: rs(16), padding: rs(14), gap: rs(12) },
                  ]}>
                  <View style={styles.etaHeaderRow}>
                    <View
                      style={[
                        styles.etaIconBox,
                        { width: rs(38), height: rs(38), borderRadius: rs(11) },
                      ]}>
                      <Clock size={rs(19)} color={APP_COLORS.deepMaroon} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.etaTitle, { fontSize: rf(14.5) }]}>
                        {lang === 'ta'
                          ? 'விரைவு டெலிவரி'
                          : 'Fast Delivery'}
                      </Text>
                      <Text style={[styles.etaSub, { fontSize: rf(11.5) }]}>
                        {lang === 'ta'
                          ? `${totalItems} பொருட்கள்`
                          : `${totalItems} ${totalItems === 1 ? 'item' : 'items'}`}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.divider} />

                  {/* Cart Item Rows */}
                  {cartItems.map(({ product, qty }, idx) => {
                    const name = lang === 'ta' ? product.ta : product.en;
                    const weight =
                      lang === 'ta' ? product.weightTa : product.weightEn;
                    const linePrice = Math.round(product.price * qty);
                    const lineMrp = Math.round(
                      Math.max(product.price, product.mrp) * qty
                    );

                    return (
                      <View
                        key={product.id}
                        style={[
                          styles.itemRow,
                          idx < cartItems.length - 1 && styles.itemRowBorder,
                          { paddingBottom: idx < cartItems.length - 1 ? rs(12) : 0 },
                        ]}>
                        <View
                          style={[
                            styles.itemThumb,
                            { width: rs(54), height: rs(54), borderRadius: rs(12) },
                          ]}>
                          <ImageWithSkeleton
                            uri={product.imageUrl}
                            fallbackEmoji={product.emoji}
                            emojiSize={rf(26)}
                            style={{ width: '100%', height: '100%' }}
                          />
                        </View>

                        <View style={{ flex: 1, gap: rs(2) }}>
                          <Text
                            style={[styles.itemName, { fontSize: rf(13) }]}
                            numberOfLines={2}>
                            {name}
                          </Text>
                          <Text style={[styles.itemWeight, { fontSize: rf(11) }]}>
                            {weight}
                          </Text>
                        </View>

                        <View style={styles.itemRightCol}>
                          <View
                            style={[
                              styles.stepper,
                              {
                                borderRadius: rs(9),
                                paddingHorizontal: rs(8),
                                paddingVertical: rs(5),
                                gap: rs(10),
                              },
                            ]}>
                            <Pressable
                              hitSlop={6}
                              onPress={() => onUpdateQty(product.id, -1)}>
                              <Text
                                style={[styles.stepperSign, { fontSize: rf(14) }]}>
                                −
                              </Text>
                            </Pressable>
                            <Text
                              style={[styles.stepperQty, { fontSize: rf(12.5) }]}>
                              {qty}
                            </Text>
                            <Pressable
                              hitSlop={6}
                              onPress={() => onUpdateQty(product.id, 1)}>
                              <Text
                                style={[styles.stepperSign, { fontSize: rf(14) }]}>
                                +
                              </Text>
                            </Pressable>
                          </View>

                          <View style={styles.itemPriceRow}>
                            {lineMrp > linePrice && (
                              <Text
                                style={[styles.itemMrp, { fontSize: rf(11) }]}>
                                ₹{lineMrp}
                              </Text>
                            )}
                            <Text
                              style={[styles.itemPrice, { fontSize: rf(13) }]}>
                              ₹{linePrice}
                            </Text>
                          </View>
                        </View>
                      </View>
                    );
                  })}

                  <View style={styles.divider} />

                  {/* Forgot something? Add More Items */}
                  <Pressable style={styles.addMoreRow} onPress={onBack}>
                    <Text style={[styles.addMoreMuted, { fontSize: rf(12.5) }]}>
                      {lang === 'ta'
                        ? 'வேறு ஏதாவது மறந்துவிட்டீர்களா?'
                        : 'Forgot something?'}
                    </Text>
                    <Text style={[styles.addMoreAction, { fontSize: rf(12.5) }]}>
                      {lang === 'ta' ? 'மேலும் சேர்' : 'Add More Items'}
                    </Text>
                  </Pressable>
                </View>

                {/* Bill Summary Card */}
                <View
                  style={[
                    styles.card,
                    { borderRadius: rs(16), padding: rs(14), gap: rs(10) },
                  ]}>
                  <View style={styles.billHeaderRow}>
                    <View
                      style={[
                        styles.billIconBox,
                        { width: rs(30), height: rs(30), borderRadius: rs(8) },
                      ]}>
                      <Receipt size={rs(16)} color={APP_COLORS.deepMaroon} />
                    </View>
                    <Text style={[styles.billTitle, { fontSize: rf(14.5) }]}>
                      {lang === 'ta' ? 'பில் சுருக்கம்' : 'Bill Summary'}
                    </Text>
                  </View>

                  <View style={styles.billRow}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={[styles.billLabel, { fontSize: rf(12.5) }]}>
                        {lang === 'ta' ? 'பொருட்கள் மொத்தம்' : 'Item Total'}
                      </Text>
                      {itemSavings > 0 && (
                        <View style={styles.savedChip}>
                          <Text style={[styles.savedChipText, { fontSize: rf(10) }]}>
                            Saved ₹{itemSavings}
                          </Text>
                        </View>
                      )}
                    </View>
                    <View style={styles.billValRow}>
                      {mrpTotal > itemTotal && (
                        <Text style={[styles.billStrike, { fontSize: rf(11.5) }]}>
                          ₹{mrpTotal}
                        </Text>
                      )}
                      <Text style={[styles.billVal, { fontSize: rf(13) }]}>
                        ₹{itemTotal}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.billRow}>
                    <Text style={[styles.billLabel, { fontSize: rf(12.5) }]}>
                      {lang === 'ta' ? 'டெலிவரி கட்டணம்' : 'Delivery Fee'}
                    </Text>
                    <View style={styles.billValRow}>
                      <Text style={[styles.billStrike, { fontSize: rf(11.5) }]}>
                        ₹{DELIVERY_FEE_ORIGINAL}
                      </Text>
                      <Text style={[styles.freeText, { fontSize: rf(12.5) }]}>
                        FREE
                      </Text>
                    </View>
                  </View>

                  <View style={styles.billRow}>
                    <Text style={[styles.billLabel, { fontSize: rf(12.5) }]}>
                      {lang === 'ta' ? 'கையாளுதல் கட்டணம்' : 'Handling Fee'}
                    </Text>
                    <Text style={[styles.billVal, { fontSize: rf(13) }]}>
                      ₹{HANDLING_FEE}
                    </Text>
                  </View>

                  <View style={styles.divider} />

                  <View style={styles.billRow}>
                    <Text style={[styles.toPayLabel, { fontSize: rf(14) }]}>
                      {lang === 'ta' ? 'செலுத்த வேண்டிய தொகை' : 'To Pay'}
                    </Text>
                    <View style={styles.billValRow}>
                      {mrpTotal > itemTotal && (
                        <Text style={[styles.billStrike, { fontSize: rf(12) }]}>
                          ₹{mrpTotal + DELIVERY_FEE_ORIGINAL + HANDLING_FEE}
                        </Text>
                      )}
                      <Text style={[styles.toPayVal, { fontSize: rf(15.5) }]}>
                        ₹{grandTotal}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Savings Summary Strip */}
                {totalSavings > 0 && (
                  <View
                    style={[
                      styles.savingsFooterCard,
                      { borderRadius: rs(14), padding: rs(12) },
                    ]}>
                    <Text style={[styles.savingsFooterLabel, { fontSize: rf(13) }]}>
                      {lang === 'ta'
                        ? 'இந்த ஆர்டரில் மொத்த சேமிப்பு'
                        : 'Savings on this order'}
                    </Text>
                    <View
                      style={[
                        styles.savingsFooterBadge,
                        {
                          paddingHorizontal: rs(10),
                          paddingVertical: rs(4),
                          borderRadius: rs(8),
                        },
                      ]}>
                      <Text style={[styles.savingsFooterAmt, { fontSize: rf(12.5) }]}>
                        ₹{totalSavings}
                      </Text>
                    </View>
                  </View>
                )}
              </ScrollView>

              {/* Sticky Bottom Checkout Bar */}
              <View
                style={[
                  styles.bottomBar,
                  {
                    paddingHorizontal: wp(4),
                    paddingTop: rs(10),
                    paddingBottom: rs(12),
                    gap: rs(10),
                  },
                ]}>
                {selectedAddress ? (
                  <View style={styles.selectedAddrRow}>
                    <MapPin size={rs(16)} color={APP_COLORS.deepMaroon} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.addrHead, { fontSize: rf(12.5) }]}>
                        {lang === 'ta'
                          ? `${getAddressLabel(selectedAddress)} முகவரிக்கு`
                          : `Delivering to ${getAddressLabel(selectedAddress)}`}
                      </Text>
                      <Text
                        style={[styles.addrSub, { fontSize: rf(11) }]}
                        numberOfLines={1}>
                        {selectedAddress.completeAddress}
                      </Text>
                    </View>
                    <Pressable
                      hitSlop={8}
                      onPress={() => setAddressSheetVisible(true)}>
                      <Text style={[styles.changeLink, { fontSize: rf(12) }]}>
                        {lang === 'ta' ? 'மாற்று' : 'Change'}
                      </Text>
                    </Pressable>
                  </View>
                ) : location?.shortAddress ? (
                  <View style={styles.selectedAddrRow}>
                    <MapPin size={rs(16)} color={APP_COLORS.deepMaroon} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.addrHead, { fontSize: rf(12.5) }]}>
                        {lang === 'ta' ? 'தற்போதைய இருப்பிடம்' : 'Current Location'}
                      </Text>
                      <Text
                        style={[styles.addrSub, { fontSize: rf(11) }]}
                        numberOfLines={1}>
                        {location.fullAddress || location.shortAddress}
                      </Text>
                    </View>
                    <Pressable
                      hitSlop={8}
                      onPress={() => setAddressSheetVisible(true)}>
                      <Text style={[styles.changeLink, { fontSize: rf(12) }]}>
                        {lang === 'ta' ? 'சேர்' : 'Add'}
                      </Text>
                    </Pressable>
                  </View>
                ) : null}

                {!selectedAddress ? (
                  <Pressable
                    style={({ pressed }) => [
                      styles.ctaBtnSingle,
                      { paddingVertical: rs(14), borderRadius: rs(14) },
                      pressed && { opacity: 0.9 },
                    ]}
                    onPress={() => setAddressSheetVisible(true)}>
                    <Text style={[styles.ctaBtnSingleText, { fontSize: rf(14.5) }]}>
                      {lang === 'ta'
                        ? 'தொடர முகவரியைத் தேர்ந்தெடுக்கவும்'
                        : 'Add Address to proceed'}
                    </Text>
                  </Pressable>
                ) : (
                  <Pressable
                    style={({ pressed }) => [
                      styles.ctaBtnSplit,
                      {
                        paddingHorizontal: rs(16),
                        paddingVertical: rs(12),
                        borderRadius: rs(14),
                      },
                      (pressed || placingOrder) && { opacity: 0.9 },
                    ]}
                    disabled={placingOrder}
                    onPress={handlePlaceOrder}>
                    <View>
                      <Text style={[styles.ctaTotalPrice, { fontSize: rf(15) }]}>
                        ₹{grandTotal}
                      </Text>
                      <Text style={[styles.ctaTotalLabel, { fontSize: rf(9.5) }]}>
                        {lang === 'ta' ? 'மொத்தம்' : 'TOTAL'}
                      </Text>
                    </View>
                    <View style={styles.ctaRightRow}>
                      {placingOrder ? (
                        <ActivityIndicator size="small" color="#FACC15" />
                      ) : (
                        <>
                          <Text style={[styles.ctaRightText, { fontSize: rf(14.5) }]}>
                            {lang === 'ta' ? 'ஆர்டர் செய்' : 'Place Order'}
                          </Text>
                          <ChevronRight size={rs(18)} color="#FACC15" />
                        </>
                      )}
                    </View>
                  </Pressable>
                )}
              </View>
            </>
          )}
        </View>
      </SafeAreaView>

      {/* Select an Address Bottom Sheet Modal */}
      <Modal
        visible={addressSheetVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setAddressSheetVisible(false)}>
        <Pressable
          style={styles.sheetBackdrop}
          onPress={() => setAddressSheetVisible(false)}>
          <Pressable
            style={[
              styles.sheetCard,
              {
                paddingHorizontal: wp(4),
                paddingTop: rs(10),
                paddingBottom: rs(24),
                borderTopLeftRadius: rs(22),
                borderTopRightRadius: rs(22),
                gap: rs(14),
              },
            ]}
            onPress={(e) => e.stopPropagation()}>
            <View style={styles.sheetHandle} />

            <View style={styles.sheetHeaderRow}>
              <Pressable
                hitSlop={10}
                onPress={() => setAddressSheetVisible(false)}>
                <ChevronLeft size={rs(20)} color={APP_COLORS.deepMaroon} />
              </Pressable>
              <Text style={[styles.sheetTitle, { fontSize: rf(16) }]}>
                {lang === 'ta' ? 'முகவரியைத் தேர்ந்தெடுக்கவும்' : 'Select an Address'}
              </Text>
            </View>

            {/* + Add New Address */}
            <Pressable
              style={[
                styles.addNewAddrBtn,
                { padding: rs(14), borderRadius: rs(14) },
              ]}
              onPress={() => {
                setAddressSheetVisible(false);
                setAddressesOverlayVisible(true);
              }}>
              <Plus size={rs(18)} color={APP_COLORS.deepMaroon} />
              <Text style={[styles.addNewAddrText, { fontSize: rf(13.5) }]}>
                {lang === 'ta' ? 'புதிய முகவரி சேர்' : 'Add New Address'}
              </Text>
              <ChevronRight size={rs(17)} color={APP_COLORS.textMuted} />
            </Pressable>

            <Text style={[styles.savedHeading, { fontSize: rf(11.5) }]}>
              {lang === 'ta' ? 'சேமித்த முகவரிகள்' : 'SAVED ADDRESSES'}
            </Text>

            {loadingAddresses ? (
              <View style={{ paddingVertical: rs(20), alignItems: 'center' }}>
                <ActivityIndicator size="small" color={APP_COLORS.deepMaroon} />
              </View>
            ) : addresses.length === 0 ? (
              <Text style={[styles.emptyAddrText, { fontSize: rf(12.5) }]}>
                {lang === 'ta'
                  ? 'சேமித்த முகவரிகள் இல்லை. மேலே உள்ள "புதிய முகவரி சேர்" என்பதைத் தட்டவும்.'
                  : 'No saved addresses yet. Tap "Add New Address" above.'}
              </Text>
            ) : (
              <ScrollView
                style={{ maxHeight: rs(280) }}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ gap: rs(10) }}>
                {addresses.map((addr) => {
                  const isSelected = selectedAddress?.id === addr.id;
                  const label = getAddressLabel(addr);
                  return (
                    <Pressable
                      key={addr.id}
                      style={[
                        styles.addrCard,
                        isSelected && styles.addrCardSelected,
                        { padding: rs(12), borderRadius: rs(14), gap: rs(10) },
                      ]}
                      onPress={() => {
                        setSelectedAddress(addr);
                        setAddressSheetVisible(false);
                        if (!addr.isDefault && session?.token) {
                          customerApi.setDefaultAddress(addr.id).catch(() => {});
                        }
                      }}>
                      <View
                        style={[
                          styles.addrIconCircle,
                          { width: rs(34), height: rs(34), borderRadius: rs(17) },
                        ]}>
                        {addr.labelType === 'Work' ? (
                          <Briefcase size={rs(16)} color={APP_COLORS.deepMaroon} />
                        ) : (
                          <Home size={rs(16)} color={APP_COLORS.deepMaroon} />
                        )}
                      </View>
                      <View style={{ flex: 1, gap: rs(2) }}>
                        <Text style={[styles.addrCardTitle, { fontSize: rf(13.5) }]}>
                          {label}
                        </Text>
                        <Text
                          style={[styles.addrCardSub, { fontSize: rf(11.5) }]}
                          numberOfLines={2}>
                          {addr.completeAddress}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Manage / Add New Address Overlay */}
      {addressesOverlayVisible && (
        <View style={styles.overlayScreen}>
          <AddressesScreenView
            lang={lang}
            userName={userName}
            phone={phone}
            onBack={() => {
              setAddressesOverlayVisible(false);
              void loadAddresses();
            }}
          />
        </View>
      )}

      {placingOrder && (
        <FullPageLoader
          overlay
          message={lang === 'ta' ? 'ஆர்டர் உறுதிப்படுத்தப்படுகிறது...' : 'Placing your order...'}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  overlayScreen: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 60,
  },
  safeArea: {
    flex: 1,
    backgroundColor: APP_COLORS.deepMaroon,
  },
  container: {
    flex: 1,
    backgroundColor: APP_COLORS.ivory,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: APP_COLORS.deepMaroon,
  },
  headerCircleBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.white,
  },
  headerSub: {
    color: APP_COLORS.amberSoft,
    fontWeight: '600',
  },
  sharePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 215, 0, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.45)',
  },
  shareText: {
    color: '#FACC15',
    fontWeight: '800',
  },
  savingsBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#DCFCE7',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(22, 101, 52, 0.14)',
  },
  savingsBannerText: {
    color: '#166534',
    fontWeight: '800',
  },
  card: {
    backgroundColor: APP_COLORS.white,
    borderWidth: 1,
    borderColor: 'rgba(107, 18, 24, 0.12)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  etaHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  etaIconBox: {
    backgroundColor: APP_COLORS.amberLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  etaTitle: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
  },
  etaSub: {
    color: APP_COLORS.textMuted,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(107, 18, 24, 0.08)',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  itemRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(107, 18, 24, 0.06)',
  },
  itemThumb: {
    backgroundColor: '#FEF9E7',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(107, 18, 24, 0.08)',
  },
  itemName: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
  },
  itemWeight: {
    color: APP_COLORS.textMuted,
    fontWeight: '600',
  },
  itemRightCol: {
    alignItems: 'flex-end',
    gap: 5,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: APP_COLORS.deepMaroon,
  },
  stepperSign: {
    color: '#FACC15',
    fontWeight: '900',
  },
  stepperQty: {
    color: APP_COLORS.white,
    fontWeight: '900',
    minWidth: 16,
    textAlign: 'center',
  },
  itemPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  itemMrp: {
    color: APP_COLORS.textLightMuted,
    textDecorationLine: 'line-through',
    fontWeight: '600',
  },
  itemPrice: {
    color: APP_COLORS.deepMaroon,
    fontWeight: '900',
  },
  addMoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 2,
  },
  addMoreMuted: {
    color: APP_COLORS.textMuted,
    fontWeight: '600',
  },
  addMoreAction: {
    color: APP_COLORS.deepMaroon,
    fontWeight: '900',
  },
  billHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  billIconBox: {
    backgroundColor: APP_COLORS.amberLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  billTitle: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
  },
  billRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  billLabel: {
    color: APP_COLORS.textMuted,
    fontWeight: '600',
  },
  savedChip: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  savedChipText: {
    color: '#166534',
    fontWeight: '800',
  },
  billValRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  billStrike: {
    color: APP_COLORS.textLightMuted,
    textDecorationLine: 'line-through',
    fontWeight: '600',
  },
  billVal: {
    color: APP_COLORS.deepMaroon,
    fontWeight: '700',
  },
  freeText: {
    color: '#166534',
    fontWeight: '900',
  },
  toPayLabel: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
  },
  toPayVal: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
    fontWeight: '900',
  },
  savingsFooterCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: 'rgba(22, 101, 52, 0.16)',
  },
  savingsFooterLabel: {
    color: '#166534',
    fontWeight: '800',
  },
  savingsFooterBadge: {
    backgroundColor: '#166534',
  },
  savingsFooterAmt: {
    color: APP_COLORS.white,
    fontWeight: '900',
  },
  bottomBar: {
    backgroundColor: APP_COLORS.white,
    borderTopWidth: 1,
    borderTopColor: 'rgba(107, 18, 24, 0.12)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 6,
  },
  selectedAddrRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  addrHead: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
  },
  addrSub: {
    color: APP_COLORS.textMuted,
    fontWeight: '600',
  },
  changeLink: {
    color: APP_COLORS.deepMaroon,
    fontWeight: '900',
  },
  ctaBtnSingle: {
    backgroundColor: APP_COLORS.deepMaroon,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaBtnSingleText: {
    ...APP_FONT_STYLES.button,
    color: '#FACC15',
    fontWeight: '900',
  },
  ctaBtnSplit: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: APP_COLORS.deepMaroon,
  },
  ctaTotalPrice: {
    color: APP_COLORS.white,
    fontWeight: '900',
  },
  ctaTotalLabel: {
    color: APP_COLORS.amberSoft,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  ctaRightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ctaRightText: {
    ...APP_FONT_STYLES.button,
    color: '#FACC15',
    fontWeight: '900',
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCircle: {
    backgroundColor: APP_COLORS.amberLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successCircle: {
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stateTitle: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
    textAlign: 'center',
  },
  stateSub: {
    color: APP_COLORS.textMuted,
    textAlign: 'center',
    fontWeight: '600',
    lineHeight: 20,
  },
  primaryBtn: {
    backgroundColor: APP_COLORS.deepMaroon,
  },
  primaryBtnText: {
    color: '#FACC15',
    fontWeight: '900',
  },
  secondaryBtn: {
    backgroundColor: APP_COLORS.white,
    borderWidth: 1.5,
    borderColor: APP_COLORS.deepMaroon,
  },
  secondaryBtnText: {
    color: APP_COLORS.deepMaroon,
    fontWeight: '800',
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    backgroundColor: APP_COLORS.ivory,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(107, 18, 24, 0.2)',
  },
  sheetHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sheetTitle: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
  },
  addNewAddrBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: APP_COLORS.white,
    borderWidth: 1,
    borderColor: 'rgba(107, 18, 24, 0.16)',
  },
  addNewAddrText: {
    flex: 1,
    color: APP_COLORS.deepMaroon,
    fontWeight: '800',
  },
  savedHeading: {
    color: APP_COLORS.textMuted,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  emptyAddrText: {
    color: APP_COLORS.textMuted,
    fontWeight: '600',
    textAlign: 'center',
    paddingVertical: 14,
  },
  addrCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: APP_COLORS.white,
    borderWidth: 1,
    borderColor: 'rgba(107, 18, 24, 0.12)',
  },
  addrCardSelected: {
    borderWidth: 1.5,
    borderColor: APP_COLORS.deepMaroon,
    backgroundColor: '#FEF9E7',
  },
  addrIconCircle: {
    backgroundColor: APP_COLORS.amberLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addrCardTitle: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
  },
  addrCardSub: {
    color: APP_COLORS.textMuted,
    fontWeight: '600',
  },
});
