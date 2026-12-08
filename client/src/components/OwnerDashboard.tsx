import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle,
  IndianRupee,
  Mic,
  Package,
  ShoppingCart,
  Users,
} from 'lucide-react-native';

import { OrderStatus, useStore } from '@/context/StoreContext';

interface OwnerDashboardProps {
  onOpenVoice: () => void;
}

type OwnerTab = 'INVENTORY' | 'ORDERS' | 'CUSTOMERS';

const STATUS_META: Record<
  OrderStatus,
  { label: string; bg: string; text: string; nextLabel?: string }
> = {
  PENDING: {
    label: 'Pending',
    bg: '#FEF3C7',
    text: '#B45309',
    nextLabel: 'Mark Packed',
  },
  PACKED: {
    label: 'Packed',
    bg: '#DBEAFE',
    text: '#1D4ED8',
    nextLabel: 'Out for Delivery',
  },
  OUT_FOR_DELIVERY: {
    label: 'Out for Delivery',
    bg: '#EDE9FE',
    text: '#6D28D9',
    nextLabel: 'Mark Delivered',
  },
  DELIVERED: {
    label: 'Delivered',
    bg: '#D1FAE5',
    text: '#047857',
  },
};

export function OwnerDashboard({ onOpenVoice }: OwnerDashboardProps) {
  const {
    products,
    orders,
    customers,
    adjustStock,
    advanceOrderStatus,
    settleCustomerBalance,
  } = useStore();

  const [activeTab, setActiveTab] = useState<OwnerTab>('INVENTORY');

  const stats = useMemo(() => {
    const todayRevenue = orders.reduce((s, o) => s + o.totalAmount, 0);
    const lowStockCount = products.filter(
      (p) => p.stock <= p.lowStockThreshold
    ).length;
    const totalKhata = customers.reduce((s, c) => s + c.khataBalance, 0);
    return {
      orderCount: orders.length,
      todayRevenue,
      lowStockCount,
      totalKhata,
    };
  }, [orders, products, customers]);

  return (
    <View style={styles.container}>
      {/* Quick Stats Cards */}
      <View style={styles.statsRow}>
        <View style={[styles.statCard, { backgroundColor: '#F0FDFA' }]}>
          <View style={styles.statIconWrap}>
            <ShoppingCart size={16} color="#0F766E" />
          </View>
          <Text style={styles.statValue}>{stats.orderCount}</Text>
          <Text style={styles.statLabel}>Today&apos;s Orders</Text>
          <Text style={styles.statSub}>₹{stats.todayRevenue}</Text>
        </View>

        <View style={[styles.statCard, { backgroundColor: '#FFFBEB' }]}>
          <View
            style={[styles.statIconWrap, { backgroundColor: '#FEF3C7' }]}>
            <AlertTriangle size={16} color="#D97706" />
          </View>
          <Text style={[styles.statValue, { color: '#B45309' }]}>
            {stats.lowStockCount}
          </Text>
          <Text style={styles.statLabel}>Low Stock</Text>
          <Text style={styles.statSub}>Needs restock</Text>
        </View>

        <View style={[styles.statCard, { backgroundColor: '#FEF2F2' }]}>
          <View
            style={[styles.statIconWrap, { backgroundColor: '#FEE2E2' }]}>
            <IndianRupee size={16} color="#DC2626" />
          </View>
          <Text style={[styles.statValue, { color: '#B91C1C' }]}>
            ₹{stats.totalKhata}
          </Text>
          <Text style={styles.statLabel}>Pending Khata</Text>
          <Text style={styles.statSub}>{customers.length} customers</Text>
        </View>
      </View>

      {/* Owner Tabs */}
      <View style={styles.tabBar}>
        <Pressable
          style={[
            styles.tabBtn,
            activeTab === 'INVENTORY' && styles.tabBtnActive,
          ]}
          onPress={() => setActiveTab('INVENTORY')}>
          <Package
            size={15}
            color={activeTab === 'INVENTORY' ? '#FFFFFF' : '#475569'}
          />
          <Text
            style={[
              styles.tabText,
              activeTab === 'INVENTORY' && styles.tabTextActive,
            ]}>
            Inventory
          </Text>
        </Pressable>

        <Pressable
          style={[styles.tabBtn, activeTab === 'ORDERS' && styles.tabBtnActive]}
          onPress={() => setActiveTab('ORDERS')}>
          <ShoppingCart
            size={15}
            color={activeTab === 'ORDERS' ? '#FFFFFF' : '#475569'}
          />
          <Text
            style={[
              styles.tabText,
              activeTab === 'ORDERS' && styles.tabTextActive,
            ]}>
            Orders ({orders.length})
          </Text>
        </Pressable>

        <Pressable
          style={[
            styles.tabBtn,
            activeTab === 'CUSTOMERS' && styles.tabBtnActive,
          ]}
          onPress={() => setActiveTab('CUSTOMERS')}>
          <Users
            size={15}
            color={activeTab === 'CUSTOMERS' ? '#FFFFFF' : '#475569'}
          />
          <Text
            style={[
              styles.tabText,
              activeTab === 'CUSTOMERS' && styles.tabTextActive,
            ]}>
            Customers
          </Text>
        </Pressable>
      </View>

      {/* Tab Content */}
      <ScrollView
        style={styles.listScroll}
        contentContainerStyle={styles.listContent}>
        {activeTab === 'INVENTORY' &&
          products.map((product) => {
            const isLow = product.stock <= product.lowStockThreshold;
            return (
              <View key={product.id} style={styles.rowCard}>
                <View style={styles.rowLeft}>
                  <Text style={styles.rowEmoji}>{product.emoji}</Text>
                  <View style={{ flex: 1 }}>
                    <View style={styles.rowTitleLine}>
                      <Text style={styles.rowTitle}>{product.name}</Text>
                      {isLow && (
                        <View style={styles.lowBadge}>
                          <Text style={styles.lowBadgeText}>LOW</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.rowSub}>
                      {product.tamilName} • ₹{product.price}/{product.unit}
                    </Text>
                    <Text
                      style={[
                        styles.stockReadout,
                        isLow && { color: '#B45309' },
                      ]}>
                      Stock: {product.stock} {product.unit}
                    </Text>
                  </View>
                </View>

                <View style={styles.adjustGroup}>
                  <Pressable
                    style={styles.adjustBtnMinus}
                    onPress={() => adjustStock(product.id, -5)}>
                    <Text style={styles.adjustBtnTextMinus}>-5</Text>
                  </Pressable>
                  <Pressable
                    style={styles.adjustBtnMinus}
                    onPress={() => adjustStock(product.id, -1)}>
                    <Text style={styles.adjustBtnTextMinus}>-1</Text>
                  </Pressable>
                  <Pressable
                    style={styles.adjustBtnPlus}
                    onPress={() => adjustStock(product.id, 1)}>
                    <Text style={styles.adjustBtnTextPlus}>+1</Text>
                  </Pressable>
                  <Pressable
                    style={styles.adjustBtnPlus}
                    onPress={() => adjustStock(product.id, 5)}>
                    <Text style={styles.adjustBtnTextPlus}>+5</Text>
                  </Pressable>
                </View>
              </View>
            );
          })}

        {activeTab === 'ORDERS' &&
          orders.map((order) => {
            const meta = STATUS_META[order.status];
            return (
              <View key={order.id} style={styles.orderCard}>
                <View style={styles.orderHeader}>
                  <View>
                    <Text style={styles.orderCustomer}>
                      {order.customerName}{' '}
                      <Text style={styles.orderId}>({order.id})</Text>
                    </Text>
                    <Text style={styles.orderMeta}>
                      {order.createdAt} • {order.paymentMethod} • ₹
                      {order.totalAmount}
                    </Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: meta.bg }]}>
                    <Text style={[styles.statusBadgeText, { color: meta.text }]}>
                      {meta.label}
                    </Text>
                  </View>
                </View>

                <View style={styles.orderItemsBox}>
                  {order.items.map((item, idx) => (
                    <Text key={`${order.id}-${idx}`} style={styles.orderItemText}>
                      • {item.quantity} {item.unit} {item.name} (₹
                      {Math.round(item.quantity * item.price)})
                    </Text>
                  ))}
                </View>

                {meta.nextLabel ? (
                  <Pressable
                    style={styles.advanceBtn}
                    onPress={() => advanceOrderStatus(order.id)}>
                    <Text style={styles.advanceBtnText}>{meta.nextLabel}</Text>
                    <ArrowRight size={15} color="#FFFFFF" />
                  </Pressable>
                ) : (
                  <View style={styles.deliveredNote}>
                    <CheckCircle size={15} color="#047857" />
                    <Text style={styles.deliveredNoteText}>
                      Completed & Delivered
                    </Text>
                  </View>
                )}
              </View>
            );
          })}

        {activeTab === 'CUSTOMERS' &&
          customers.map((customer) => (
            <View key={customer.id} style={styles.customerCard}>
              <View style={styles.customerLeft}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {customer.name.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View>
                  <Text style={styles.customerName}>{customer.name}</Text>
                  <Text style={styles.customerPhone}>{customer.phone}</Text>
                  <Text style={styles.customerDate}>
                    Last: {customer.lastOrderDate}
                  </Text>
                </View>
              </View>

              <View style={styles.customerRight}>
                <Text style={styles.khataLabel}>Khata Due</Text>
                <Text
                  style={[
                    styles.khataAmount,
                    customer.khataBalance === 0 && { color: '#047857' },
                  ]}>
                  ₹{customer.khataBalance}
                </Text>
                {customer.khataBalance > 0 && (
                  <Pressable
                    style={styles.settleBtn}
                    onPress={() => settleCustomerBalance(customer.id)}>
                    <Text style={styles.settleBtnText}>Mark Paid</Text>
                  </Pressable>
                )}
              </View>
            </View>
          ))}
      </ScrollView>

      {/* Floating AI Voice Mic Button */}
      <Pressable style={styles.micFab} onPress={onOpenVoice}>
        <Mic size={24} color="#FFFFFF" />
        <Text style={styles.micFabLabel}>AI Voice</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 10,
  },
  statCard: {
    flex: 1,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  statIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F766E',
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
    marginTop: 2,
  },
  statSub: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 1,
  },
  tabBar: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 14,
    backgroundColor: '#E2E8F0',
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: 9,
  },
  tabBtnActive: {
    backgroundColor: '#0F766E',
  },
  tabText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
  listScroll: {
    flex: 1,
    marginTop: 12,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 96,
    gap: 10,
  },
  rowCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rowEmoji: {
    fontSize: 26,
  },
  rowTitleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  lowBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  lowBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#B45309',
  },
  rowSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  stockReadout: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F766E',
    marginTop: 2,
  },
  adjustGroup: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'flex-end',
  },
  adjustBtnMinus: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#FEE2E2',
  },
  adjustBtnPlus: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#D1FAE5',
  },
  adjustBtnTextMinus: {
    fontSize: 12,
    fontWeight: '800',
    color: '#B91C1C',
  },
  adjustBtnTextPlus: {
    fontSize: 12,
    fontWeight: '800',
    color: '#047857',
  },
  orderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  orderCustomer: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  orderId: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  orderMeta: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  orderItemsBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 10,
    gap: 4,
  },
  orderItemText: {
    fontSize: 12,
    color: '#334155',
    fontWeight: '500',
  },
  advanceBtn: {
    backgroundColor: '#0F766E',
    borderRadius: 10,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  advanceBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  deliveredNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 6,
  },
  deliveredNoteText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#047857',
  },
  customerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  customerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F766E',
  },
  customerName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  customerPhone: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 1,
  },
  customerDate: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },
  customerRight: {
    alignItems: 'flex-end',
  },
  khataLabel: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
  khataAmount: {
    fontSize: 17,
    fontWeight: '800',
    color: '#DC2626',
    marginVertical: 2,
  },
  settleBtn: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#6EE7B7',
    marginTop: 2,
  },
  settleBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#047857',
  },
  micFab: {
    position: 'absolute',
    right: 16,
    bottom: 20,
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
  micFabLabel: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
});
