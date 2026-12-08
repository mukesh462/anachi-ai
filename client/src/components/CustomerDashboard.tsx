import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  CheckCircle2,
  Mic,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react-native';

import { PaymentMethod, Product, useStore } from '@/context/StoreContext';

interface CustomerDashboardProps {
  onOpenVoice: () => void;
}

const CATEGORIES = [
  'All',
  'Rice & Grains',
  'Pulses & Dal',
  'Cooking Oil',
  'Essentials',
  'Dairy',
];

export function CustomerDashboard({ onOpenVoice }: CustomerDashboardProps) {
  const {
    products,
    cart,
    cartTotal,
    cartItemCount,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    placeOrder,
  } = useStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [checkoutVisible, setCheckoutVisible] = useState(false);
  const [customerName, setCustomerName] = useState('Surya');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [lastPlacedOrderId, setLastPlacedOrderId] = useState<string | null>(null);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCategory =
        selectedCategory === 'All' || p.category === selectedCategory;
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.tamilName.toLowerCase().includes(q) ||
        p.aliases.some((a) => a.toLowerCase().includes(q));
      return matchesCategory && matchesSearch;
    });
  }, [products, searchQuery, selectedCategory]);

  const getCartQuantity = (productId: string) => {
    return cart.find((item) => item.productId === productId)?.quantity ?? 0;
  };

  const handleCheckout = () => {
    const order = placeOrder(customerName, paymentMethod);
    if (order) {
      setCheckoutVisible(false);
      setLastPlacedOrderId(order.id);
      setTimeout(() => setLastPlacedOrderId(null), 4000);
    }
  };

  const renderProductCard = ({ item }: { item: Product }) => {
    const qtyInCart = getCartQuantity(item.id);
    const outOfStock = item.stock <= 0;

    return (
      <View style={styles.card}>
        <View style={styles.cardTop}>
          <View style={styles.emojiBadge}>
            <Text style={styles.emojiText}>{item.emoji}</Text>
          </View>
          <View
            style={[
              styles.stockPill,
              item.stock <= item.lowStockThreshold && styles.stockPillLow,
            ]}>
            <Text
              style={[
                styles.stockPillText,
                item.stock <= item.lowStockThreshold && styles.stockPillTextLow,
              ]}>
              {item.stock} {item.unit} left
            </Text>
          </View>
        </View>

        <Text style={styles.productName} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.productTamil} numberOfLines={1}>
          {item.tamilName}
        </Text>

        <View style={styles.cardFooter}>
          <View>
            <Text style={styles.price}>₹{item.price}</Text>
            <Text style={styles.unit}>per {item.unit}</Text>
          </View>

          {qtyInCart > 0 ? (
            <View style={styles.stepper}>
              <Pressable
                style={styles.stepperBtn}
                onPress={() => updateCartQuantity(item.id, qtyInCart - 1)}>
                <Minus size={14} color="#FFFFFF" />
              </Pressable>
              <Text style={styles.stepperQty}>{qtyInCart}</Text>
              <Pressable
                style={styles.stepperBtn}
                onPress={() => updateCartQuantity(item.id, qtyInCart + 1)}>
                <Plus size={14} color="#FFFFFF" />
              </Pressable>
            </View>
          ) : (
            <Pressable
              disabled={outOfStock}
              style={[styles.addBtn, outOfStock && styles.addBtnDisabled]}
              onPress={() => addToCart(item.id, 1)}>
              <Plus size={14} color="#FFFFFF" />
              <Text style={styles.addBtnText}>
                {outOfStock ? 'Out' : 'Add'}
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {lastPlacedOrderId && (
        <View style={styles.successBanner}>
          <CheckCircle2 size={18} color="#065F46" />
          <Text style={styles.successBannerText}>
            Order {lastPlacedOrderId} placed! Switch to OWNER to track it.
          </Text>
        </View>
      )}

      {/* Search Bar */}
      <View style={styles.searchWrap}>
        <Search size={18} color="#64748B" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search Ponni rice, paruppu, oil..."
          placeholderTextColor="#94A3B8"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <Pressable onPress={() => setSearchQuery('')}>
            <X size={16} color="#64748B" />
          </Pressable>
        )}
      </View>

      {/* Category Filter */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryRow}
        style={styles.categoryScroll}>
        {CATEGORIES.map((category) => {
          const active = selectedCategory === category;
          return (
            <Pressable
              key={category}
              onPress={() => setSelectedCategory(category)}
              style={[styles.categoryChip, active && styles.categoryChipActive]}>
              <Text
                style={[
                  styles.categoryChipText,
                  active && styles.categoryChipTextActive,
                ]}>
                {category}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Product Grid */}
      <FlatList
        data={filteredProducts}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.gridRow}
        contentContainerStyle={[
          styles.gridContent,
          cartItemCount > 0 && { paddingBottom: 150 },
        ]}
        renderItem={renderProductCard}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No groceries found</Text>
            <Text style={styles.emptySub}>
              Try another keyword or clear your category filter.
            </Text>
          </View>
        }
      />

      {/* Live Cart Summary Bar */}
      {cartItemCount > 0 && (
        <View style={styles.cartBar}>
          <View style={styles.cartBarLeft}>
            <View style={styles.cartIconCircle}>
              <ShoppingBag size={18} color="#FFFFFF" />
            </View>
            <View>
              <Text style={styles.cartBarCount}>
                {cart.length} {cart.length === 1 ? 'item' : 'items'} in cart
              </Text>
              <Text style={styles.cartBarTotal}>₹{Math.round(cartTotal)}</Text>
            </View>
          </View>
          <Pressable
            style={styles.checkoutBtn}
            onPress={() => setCheckoutVisible(true)}>
            <Text style={styles.checkoutBtnText}>Checkout →</Text>
          </Pressable>
        </View>
      )}

      {/* Floating AI Voice Mic Button */}
      <Pressable
        style={[
          styles.micFab,
          cartItemCount > 0 ? styles.micFabAboveCart : styles.micFabBottom,
        ]}
        onPress={onOpenVoice}>
        <Mic size={24} color="#FFFFFF" />
        <Text style={styles.micFabLabel}>AI Voice</Text>
      </Pressable>

      {/* Checkout Modal */}
      <Modal
        visible={checkoutVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setCheckoutVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Order Summary</Text>
              <Pressable onPress={() => setCheckoutVisible(false)}>
                <X size={22} color="#475569" />
              </Pressable>
            </View>

            <ScrollView style={styles.modalItems}>
              {cart.map((item) => {
                const product = products.find((p) => p.id === item.productId);
                if (!product) return null;
                return (
                  <View key={item.productId} style={styles.cartItemRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cartItemName}>{product.name}</Text>
                      <Text style={styles.cartItemMeta}>
                        {item.quantity} {product.unit} × ₹{product.price}
                      </Text>
                    </View>
                    <Text style={styles.cartItemSub}>
                      ₹{Math.round(item.quantity * product.price)}
                    </Text>
                    <Pressable
                      style={styles.removeIconBtn}
                      onPress={() => removeFromCart(item.productId)}>
                      <Trash2 size={16} color="#EF4444" />
                    </Pressable>
                  </View>
                );
              })}
            </ScrollView>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Customer Name</Text>
              <TextInput
                style={styles.nameInput}
                value={customerName}
                onChangeText={setCustomerName}
                placeholder="Enter your name"
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Payment Method</Text>
              <View style={styles.paymentRow}>
                {(['COD', 'UPI'] as PaymentMethod[]).map((method) => {
                  const active = paymentMethod === method;
                  return (
                    <Pressable
                      key={method}
                      style={[
                        styles.paymentOption,
                        active && styles.paymentOptionActive,
                      ]}
                      onPress={() => setPaymentMethod(method)}>
                      <Text
                        style={[
                          styles.paymentOptionText,
                          active && styles.paymentOptionTextActive,
                        ]}>
                        {method === 'COD'
                          ? '💵 Cash on Delivery'
                          : '📱 UPI / GPay'}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Grand Total</Text>
              <Text style={styles.totalValue}>₹{Math.round(cartTotal)}</Text>
            </View>

            <Pressable style={styles.placeOrderBtn} onPress={handleCheckout}>
              <Text style={styles.placeOrderBtnText}>
                Confirm Order (₹{Math.round(cartTotal)})
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#D1FAE5',
    marginHorizontal: 16,
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#6EE7B7',
  },
  successBannerText: {
    color: '#065F46',
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
    paddingVertical: 0,
  },
  categoryScroll: {
    maxHeight: 48,
    marginTop: 10,
  },
  categoryRow: {
    paddingHorizontal: 16,
    gap: 8,
    alignItems: 'center',
  },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  categoryChipActive: {
    backgroundColor: '#0F766E',
    borderColor: '#0F766E',
  },
  categoryChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  categoryChipTextActive: {
    color: '#FFFFFF',
  },
  gridContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 96,
  },
  gridRow: {
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  card: {
    width: '48.5%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  emojiBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#F0FDFA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emojiText: {
    fontSize: 22,
  },
  stockPill: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
  },
  stockPillLow: {
    backgroundColor: '#FEF3C7',
  },
  stockPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#047857',
  },
  stockPillTextLow: {
    color: '#B45309',
  },
  productName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  productTamil: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    marginBottom: 10,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  price: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F766E',
  },
  unit: {
    fontSize: 11,
    color: '#64748B',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#0F766E',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  addBtnDisabled: {
    backgroundColor: '#CBD5E1',
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F766E',
    borderRadius: 10,
    paddingHorizontal: 4,
    paddingVertical: 4,
    gap: 8,
  },
  stepperBtn: {
    width: 24,
    height: 24,
    borderRadius: 7,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperQty: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
    minWidth: 18,
    textAlign: 'center',
  },
  emptyState: {
    paddingVertical: 48,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#334155',
  },
  emptySub: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 4,
  },
  cartBar: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 16,
    backgroundColor: '#0F172A',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
  },
  cartBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cartIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#0F766E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBarCount: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '600',
  },
  cartBarTotal: {
    fontSize: 17,
    color: '#FFFFFF',
    fontWeight: '800',
  },
  checkoutBtn: {
    backgroundColor: '#10B981',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  checkoutBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  micFab: {
    position: 'absolute',
    right: 16,
    backgroundColor: '#D97706',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 999,
    shadowColor: '#D97706',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },
  micFabBottom: {
    bottom: 20,
  },
  micFabAboveCart: {
    bottom: 88,
  },
  micFabLabel: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalItems: {
    maxHeight: 200,
    marginBottom: 14,
  },
  cartItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 10,
  },
  cartItemName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  cartItemMeta: {
    fontSize: 12,
    color: '#64748B',
  },
  cartItemSub: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F766E',
  },
  removeIconBtn: {
    padding: 6,
  },
  fieldGroup: {
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 6,
  },
  nameInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
  },
  paymentRow: {
    flexDirection: 'row',
    gap: 10,
  },
  paymentOption: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
  },
  paymentOptionActive: {
    borderColor: '#0F766E',
    backgroundColor: '#F0FDFA',
  },
  paymentOptionText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  paymentOptionTextActive: {
    color: '#0F766E',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    marginBottom: 12,
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#334155',
  },
  totalValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F766E',
  },
  placeOrderBtn: {
    backgroundColor: '#0F766E',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  placeOrderBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
});
