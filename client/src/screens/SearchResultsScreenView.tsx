import React, { useEffect, useMemo, useState } from 'react';
import {
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Clock, X } from 'lucide-react-native';

import { APP_COLORS, APP_FONT_STYLES } from '@/constants/appTheme';
import {
  ALL_UI_PRODUCTS,
  AppLang,
  UiProduct,
} from '@/data/nambaKadaiUiData';
import { ProductDetailScreenView } from '@/screens/ProductDetailScreenView';
import { useResponsive } from '@/utils/responsive';

interface SearchResultsScreenViewProps {
  searchQuery: string;
  lang?: AppLang;
  cart: Record<string, number>;
  onUpdateQty: (productId: string, delta: number) => void;
  onBack: () => void;
  onClearAndBack: () => void;
}

export function SearchResultsScreenView({
  searchQuery,
  lang = 'en',
  cart,
  onUpdateQty,
  onBack,
  onClearAndBack,
}: SearchResultsScreenViewProps) {
  const { rs, rf, wp } = useResponsive();
  const [selectedProduct, setSelectedProduct] = useState<UiProduct | null>(null);

  useEffect(() => {
    if (selectedProduct) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [onBack, selectedProduct]);

  const results = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return ALL_UI_PRODUCTS.slice(0, 6);
    const exact = ALL_UI_PRODUCTS.filter(
      (p) =>
        p.en.toLowerCase().includes(q) ||
        p.ta.toLowerCase().includes(q) ||
        (p.tagEn && p.tagEn.toLowerCase().includes(q)) ||
        (p.tagTa && p.tagTa.toLowerCase().includes(q))
    );
    return exact.length > 0 ? exact : ALL_UI_PRODUCTS.slice(0, 4);
  }, [searchQuery]);

  const similarProducts = useMemo(() => {
    const resultIds = new Set(results.map((r) => r.id));
    return ALL_UI_PRODUCTS.filter((p) => !resultIds.has(p.id)).slice(0, 4);
  }, [results]);

  const renderResultCard = (item: UiProduct) => {
    const qty = cart[item.id] || 0;
    const name = lang === 'ta' ? item.ta : item.en;
    const weight = lang === 'ta' ? item.weightTa : item.weightEn;
    const discountPct =
      item.mrp > item.price
        ? Math.round(((item.mrp - item.price) / item.mrp) * 100)
        : 0;

    return (
      <Pressable
        key={item.id}
        style={[
          styles.card,
          { borderRadius: rs(14), padding: rs(10), width: '48.2%' },
        ]}
        onPress={() => setSelectedProduct(item)}>
        {/* Image / Emoji Hero */}
        <View
          style={[
            styles.imageBox,
            { height: rs(108), borderRadius: rs(12), marginBottom: rs(8) },
          ]}>
          {discountPct > 0 && (
            <View
              style={[
                styles.discountBadge,
                { paddingHorizontal: rs(6), paddingVertical: rs(3), borderRadius: rs(6) },
              ]}>
              <Text style={[styles.discountText, { fontSize: rf(9) }]}>
                {discountPct}%{'\n'}OFF
              </Text>
            </View>
          )}
          <Text style={{ fontSize: rf(46) }}>{item.emoji}</Text>
        </View>

        {/* Delivery ETA Pill */}
        <View style={styles.etaPill}>
          <Clock size={rs(10)} color="#166534" />
          <Text style={[styles.etaText, { fontSize: rf(9) }]}>14 MINS</Text>
        </View>

        {/* Title & Weight */}
        <Text
          style={[styles.cardTitle, { fontSize: rf(12.5), marginTop: rs(4) }]}
          numberOfLines={2}>
          {name}
        </Text>
        <Text style={[styles.cardWeight, { fontSize: rf(11), marginTop: rs(2) }]}>
          {weight}
        </Text>

        {/* Price + ADD / Stepper */}
        <View style={[styles.cardBottomRow, { marginTop: rs(10) }]}>
          <View>
            <Text style={[styles.priceText, { fontSize: rf(14) }]}>
              ₹{item.price}
            </Text>
            {item.mrp > item.price && (
              <Text style={[styles.mrpText, { fontSize: rf(10.5) }]}>
                ₹{item.mrp}
              </Text>
            )}
          </View>

          {qty === 0 ? (
            <Pressable
              style={({ pressed }) => [
                styles.addBtn,
                {
                  paddingHorizontal: rs(16),
                  paddingVertical: rs(7),
                  borderRadius: rs(8),
                },
                pressed && { opacity: 0.8 },
              ]}
              onPress={(e) => {
                e.stopPropagation();
                onUpdateQty(item.id, 1);
              }}>
              <Text style={[styles.addBtnText, { fontSize: rf(12) }]}>
                {lang === 'ta' ? 'சேர்' : 'ADD'}
              </Text>
            </Pressable>
          ) : (
            <View
              style={[
                styles.stepperBox,
                { borderRadius: rs(8), paddingHorizontal: rs(6), paddingVertical: rs(5) },
              ]}>
              <Pressable
                style={styles.stepperHit}
                onPress={(e) => {
                  e.stopPropagation();
                  onUpdateQty(item.id, -1);
                }}>
                <Text style={[styles.stepperText, { fontSize: rf(13) }]}>-</Text>
              </Pressable>
              <Text style={[styles.stepperQty, { fontSize: rf(12) }]}>{qty}</Text>
              <Pressable
                style={styles.stepperHit}
                onPress={(e) => {
                  e.stopPropagation();
                  onUpdateQty(item.id, 1);
                }}>
                <Text style={[styles.stepperText, { fontSize: rf(13) }]}>+</Text>
              </Pressable>
            </View>
          )}
        </View>
      </Pressable>
    );
  };

  if (selectedProduct) {
    return (
      <ProductDetailScreenView
        product={selectedProduct}
        lang={lang}
        cart={cart}
        onUpdateQty={onUpdateQty}
        onSelectProduct={setSelectedProduct}
        onOpenSearch={() => {
          setSelectedProduct(null);
          onBack();
        }}
        onBack={() => setSelectedProduct(null)}
      />
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.container}>
        {/* Top Search Pill Header */}
        <View
          style={[
            styles.headerWrap,
            { paddingHorizontal: wp(4), paddingTop: rs(10), paddingBottom: rs(12) },
          ]}>
          <View
            style={[
              styles.searchPill,
              { borderRadius: rs(14), paddingHorizontal: rs(12), paddingVertical: rs(10) },
            ]}>
            <Pressable
              onPress={onBack}
              hitSlop={8}
              style={styles.iconBtn}
              accessibilityLabel="Back to search">
              <ArrowLeft size={rs(19)} color={APP_COLORS.deepMaroon} />
            </Pressable>

            <Pressable style={styles.queryTapArea} onPress={onBack}>
              <Text
                style={[styles.queryText, { fontSize: rf(14) }]}
                numberOfLines={1}>
                {searchQuery}
              </Text>
            </Pressable>

            <Pressable
              onPress={onClearAndBack}
              hitSlop={8}
              style={styles.iconBtn}
              accessibilityLabel="Clear search">
              <X size={rs(18)} color={APP_COLORS.deepMaroon} />
            </Pressable>
          </View>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: wp(4),
            paddingTop: rs(12),
            paddingBottom: rs(28),
            gap: rs(16),
          }}>
          <Text style={[styles.resultsHeading, { fontSize: rf(14.5) }]}>
            {lang === 'ta'
              ? `"${searchQuery}" - தேடல் முடிவுகள்`
              : `Showing results for "${searchQuery}"`}
          </Text>

          {/* 2-Column Product Results Grid */}
          <View style={styles.grid}>{results.map(renderResultCard)}</View>

          {/* Similar Items Section */}
          {similarProducts.length > 0 && (
            <View style={{ gap: rs(12), marginTop: rs(6) }}>
              <Text style={[styles.similarHeading, { fontSize: rf(15.5) }]}>
                {lang === 'ta' ? 'இதே போன்ற பொருட்கள்' : 'Similar items'}
              </Text>
              <View style={styles.grid}>
                {similarProducts.map(renderResultCard)}
              </View>
            </View>
          )}
        </ScrollView>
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
  headerWrap: {
    backgroundColor: APP_COLORS.deepMaroon,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  searchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: APP_COLORS.white,
    borderWidth: 1.5,
    borderColor: APP_COLORS.gold,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 4,
  },
  iconBtn: {
    padding: 2,
  },
  queryTapArea: {
    flex: 1,
  },
  queryText: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
  },
  resultsHeading: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  card: {
    backgroundColor: APP_COLORS.white,
    borderWidth: 1,
    borderColor: 'rgba(107, 18, 24, 0.12)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  imageBox: {
    backgroundColor: '#FEF9E7',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  discountBadge: {
    position: 'absolute',
    top: 6,
    left: 6,
    backgroundColor: APP_COLORS.deepMaroon,
  },
  discountText: {
    color: '#FACC15',
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 11,
  },
  etaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  etaText: {
    color: '#166534',
    fontWeight: '800',
  },
  cardTitle: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
    minHeight: 34,
  },
  cardWeight: {
    color: APP_COLORS.textMuted,
    fontWeight: '600',
  },
  cardBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  priceText: {
    color: APP_COLORS.deepMaroon,
    fontWeight: '900',
  },
  mrpText: {
    color: APP_COLORS.textLightMuted,
    textDecorationLine: 'line-through',
    fontWeight: '600',
  },
  addBtn: {
    backgroundColor: '#FFFDF7',
    borderWidth: 1.5,
    borderColor: '#16A34A',
  },
  addBtnText: {
    color: '#16A34A',
    fontWeight: '900',
  },
  stepperBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#16A34A',
  },
  stepperHit: {
    paddingHorizontal: 4,
  },
  stepperText: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  stepperQty: {
    color: '#FFFFFF',
    fontWeight: '900',
    minWidth: 14,
    textAlign: 'center',
  },
  similarHeading: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
  },
});
