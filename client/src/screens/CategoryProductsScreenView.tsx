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
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
  SlidersHorizontal,
  Star,
  Zap,
} from 'lucide-react-native';

import {
  CategoryFiltersModal,
  CategoryFilterState,
  DEFAULT_CATEGORY_FILTERS,
  FilterTabKey,
  PRICE_SLIDER_MAX,
  PRICE_SLIDER_MIN,
} from '@/components/category/CategoryFiltersModal';
import { APP_COLORS, APP_FONT_STYLES } from '@/constants/appTheme';
import {
  AppLang,
  HOME_CATEGORIES,
  UI_PRODUCTS,
  UiCategory,
  UiProduct,
} from '@/data/nambaKadaiUiData';
import { ProductDetailScreenView } from '@/screens/ProductDetailScreenView';
import { useResponsive } from '@/utils/responsive';

interface CategoryProductsScreenViewProps {
  initialCategory?: UiCategory['target'];
  lang?: AppLang;
  cart: Record<string, number>;
  onUpdateQty: (productId: string, delta: number) => void;
  onOpenSearch?: () => void;
  onBack: () => void;
}

const SIDEBAR_ITEMS: Array<{
  target: UiCategory['target'];
  en: string;
  ta: string;
  emoji: string;
  bg: string;
}> = [
  { target: 'bestseller', en: 'Top Picks', ta: 'சிறந்தவை', emoji: '⭐', bg: '#FEF3C7' },
  ...HOME_CATEGORIES.filter((c) => c.target !== 'bestseller').map((c) => ({
    target: c.target,
    en: c.en,
    ta: c.ta,
    emoji: c.emoji,
    bg: c.bg,
  })),
];

export function CategoryProductsScreenView({
  initialCategory = 'bestseller',
  lang = 'en',
  cart,
  onUpdateQty,
  onOpenSearch,
  onBack,
}: CategoryProductsScreenViewProps) {
  const { rs, rf, wp } = useResponsive();
  const [activeCategory, setActiveCategory] =
    useState<UiCategory['target']>(initialCategory);
  const [filters, setFilters] = useState<CategoryFilterState>(
    DEFAULT_CATEGORY_FILTERS
  );
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [filterInitialTab, setFilterInitialTab] = useState<FilterTabKey>('type');
  const [selectedProduct, setSelectedProduct] = useState<UiProduct | null>(null);

  useEffect(() => {
    if (selectedProduct) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [onBack, selectedProduct]);

  const activeCategoryMeta = useMemo(
    () =>
      SIDEBAR_ITEMS.find((c) => c.target === activeCategory) ?? SIDEBAR_ITEMS[0],
    [activeCategory]
  );

  const categoryProducts = useMemo(() => {
    const base = UI_PRODUCTS[activeCategory] || UI_PRODUCTS.bestseller;
    return base.filter((item) => {
      if (item.price < filters.minPrice || item.price > filters.maxPrice) return false;
      if (filters.weights.length > 0) {
        const weightStr = `${item.weightEn} ${item.weightTa}`.toLowerCase();
        const matchesWeight = filters.weights.some((w) =>
          weightStr.includes(w.toLowerCase())
        );
        if (!matchesWeight) return false;
      }
      return true;
    });
  }, [activeCategory, filters]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.types.length > 0) count += 1;
    if (filters.brands.length > 0) count += 1;
    if (filters.minPrice > PRICE_SLIDER_MIN || filters.maxPrice < PRICE_SLIDER_MAX) {
      count += 1;
    }
    if (filters.weights.length > 0) count += 1;
    if (filters.packaging.length > 0) count += 1;
    return count;
  }, [filters]);

  const openFilterSheet = (tab: FilterTabKey) => {
    setFilterInitialTab(tab);
    setFilterModalVisible(true);
  };

  if (selectedProduct) {
    return (
      <ProductDetailScreenView
        product={selectedProduct}
        lang={lang}
        cart={cart}
        onUpdateQty={onUpdateQty}
        onSelectProduct={setSelectedProduct}
        onOpenSearch={onOpenSearch}
        onBack={() => setSelectedProduct(null)}
      />
    );
  }

  const categoryTitle =
    lang === 'ta' ? activeCategoryMeta.ta : activeCategoryMeta.en;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.container}>
        {/* Top Header */}
        <View style={[styles.topHeader, { paddingHorizontal: wp(3.5), paddingVertical: rs(10) }]}>
          <Pressable
            style={[styles.circleBtn, { width: rs(36), height: rs(36), borderRadius: rs(18) }]}
            onPress={onBack}>
            <ChevronLeft size={rs(20)} color={APP_COLORS.deepMaroon} />
          </Pressable>

          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { fontSize: rf(15.5) }]} numberOfLines={1}>
              {categoryTitle}
            </Text>
            <View style={styles.etaSubRow}>
              <Zap size={rs(11)} color="#7C3AED" fill="#7C3AED" />
              <Text style={[styles.etaText, { fontSize: rf(11) }]}>11 mins</Text>
              <Text style={[styles.addressText, { fontSize: rf(11) }]} numberOfLines={1}>
                • {lang === 'ta' ? 'பெருங்குடி, சென்னை' : 'Perungudi, Chennai'}
              </Text>
            </View>
          </View>

          {onOpenSearch && (
            <Pressable
              style={[styles.circleBtn, { width: rs(36), height: rs(36), borderRadius: rs(18) }]}
              onPress={onOpenSearch}>
              <Search size={rs(18)} color={APP_COLORS.deepMaroon} />
            </Pressable>
          )}
        </View>

        {/* Breadcrumb */}
        <View style={[styles.breadcrumbBar, { paddingHorizontal: wp(3.5), paddingVertical: rs(7) }]}>
          <Pressable onPress={onBack}>
            <Text style={[styles.breadcrumbLink, { fontSize: rf(11.5) }]}>
              {lang === 'ta' ? 'முகப்பு' : 'Home'}
            </Text>
          </Pressable>
          <ChevronRight size={rs(13)} color="#94A3B8" />
          <Text style={[styles.breadcrumbLink, { fontSize: rf(11.5) }]}>
            {lang === 'ta' ? 'பிரிவுகள்' : 'Categories'}
          </Text>
          <ChevronRight size={rs(13)} color="#94A3B8" />
          <Text style={[styles.breadcrumbActive, { fontSize: rf(11.5) }]} numberOfLines={1}>
            {categoryTitle}
          </Text>
        </View>

        {/* Split Pane: Left Subcategory Rail + Right Filter/Products */}
        <View style={styles.splitMain}>
          {/* Left Vertical Sidebar (fixed width wrapper so ScrollView doesn't flex-expand) */}
          <View style={[styles.leftRailWrap, { width: rs(78) }]}>
            <ScrollView
              style={styles.leftRail}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingVertical: rs(8), gap: rs(6) }}>
              {SIDEBAR_ITEMS.map((cat) => {
                const isSelected = cat.target === activeCategory;
                return (
                  <Pressable
                    key={cat.target}
                    style={[
                      styles.railItem,
                      isSelected && styles.railItemActive,
                      { paddingVertical: rs(8), paddingHorizontal: rs(6) },
                    ]}
                    onPress={() => setActiveCategory(cat.target)}>
                    <View
                      style={[
                        styles.railIconBox,
                        {
                          width: rs(44),
                          height: rs(44),
                          borderRadius: rs(12),
                          backgroundColor: cat.bg,
                        },
                        isSelected && styles.railIconBoxActive,
                      ]}>
                      <Text style={{ fontSize: rf(21) }}>{cat.emoji}</Text>
                    </View>
                    <Text
                      style={[
                        styles.railLabel,
                        isSelected && styles.railLabelActive,
                        { fontSize: rf(9.5), marginTop: rs(4) },
                      ]}
                      numberOfLines={2}>
                      {lang === 'ta' ? cat.ta : cat.en}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Right Product Area */}
          <ScrollView
            style={styles.rightArea}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ padding: rs(10), gap: rs(10), paddingBottom: rs(28) }}>
            {/* Filter Chips Row */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: rs(8), alignItems: 'center' }}>
              <Pressable
                style={[
                  styles.filterChip,
                  activeFilterCount > 0 && styles.filterChipActive,
                  { paddingHorizontal: rs(10), paddingVertical: rs(7), borderRadius: rs(10) },
                ]}
                onPress={() => openFilterSheet('type')}>
                <SlidersHorizontal size={rs(14)} color={APP_COLORS.deepMaroon} />
                {activeFilterCount > 0 && (
                  <View style={styles.filterCountBadge}>
                    <Text style={styles.filterCountText}>{activeFilterCount}</Text>
                  </View>
                )}
              </Pressable>

              <Pressable
                style={[
                  styles.filterChip,
                  filters.types.length > 0 && styles.filterChipActive,
                  { paddingHorizontal: rs(10), paddingVertical: rs(7), borderRadius: rs(10) },
                ]}
                onPress={() => openFilterSheet('type')}>
                <Text style={[styles.filterChipText, { fontSize: rf(11.5) }]}>Type</Text>
                <ChevronDown size={rs(13)} color={APP_COLORS.deepMaroon} />
              </Pressable>

              <Pressable
                style={[
                  styles.filterChip,
                  filters.brands.length > 0 && styles.filterChipActive,
                  { paddingHorizontal: rs(10), paddingVertical: rs(7), borderRadius: rs(10) },
                ]}
                onPress={() => openFilterSheet('brand')}>
                <Text style={[styles.filterChipText, { fontSize: rf(11.5) }]}>Brand</Text>
                <ChevronDown size={rs(13)} color={APP_COLORS.deepMaroon} />
              </Pressable>

              <Pressable
                style={[
                  styles.filterChip,
                  (filters.minPrice > PRICE_SLIDER_MIN ||
                    filters.maxPrice < PRICE_SLIDER_MAX) &&
                    styles.filterChipActive,
                  { paddingHorizontal: rs(10), paddingVertical: rs(7), borderRadius: rs(10) },
                ]}
                onPress={() => openFilterSheet('price')}>
                <Text style={[styles.filterChipText, { fontSize: rf(11.5) }]}>Price</Text>
                <ChevronDown size={rs(13)} color={APP_COLORS.deepMaroon} />
              </Pressable>
            </ScrollView>

            {/* Compact Category Promo Banner */}
            <View style={[styles.promoStrip, { borderRadius: rs(14), padding: rs(12) }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.promoTitle, { fontSize: rf(13.5) }]}>
                  {lang === 'ta'
                    ? `${categoryTitle} சிறப்பு தள்ளுபடி!`
                    : `Fresh ${categoryTitle} Deals!`}
                </Text>
                <Text style={[styles.promoSub, { fontSize: rf(11), marginTop: rs(2) }]}>
                  {lang === 'ta'
                    ? '11 நிமிடங்களில் உங்கள் வீட்டு வாசலில்'
                    : 'Delivered fresh in 11 mins from Anachi Kadai'}
                </Text>
              </View>
              <Text style={{ fontSize: rf(30) }}>{activeCategoryMeta.emoji}</Text>
            </View>

            {/* 2-Column Product Grid */}
            {categoryProducts.length === 0 ? (
              <View style={[styles.emptyBox, { padding: rs(20), borderRadius: rs(14) }]}>
                <Text style={[styles.emptyText, { fontSize: rf(13) }]}>
                  No products match the selected filters.
                </Text>
                <Pressable
                  style={[styles.resetBtn, { marginTop: rs(10), paddingHorizontal: rs(14), paddingVertical: rs(8), borderRadius: rs(8) }]}
                  onPress={() => setFilters(DEFAULT_CATEGORY_FILTERS)}>
                  <Text style={[styles.resetBtnText, { fontSize: rf(12) }]}>
                    Clear Filters
                  </Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.grid}>
                {categoryProducts.map((item) => {
                  const qty = cart[item.id] || 0;
                  const name = lang === 'ta' ? item.ta : item.en;
                  const weight = lang === 'ta' ? item.weightTa : item.weightEn;
                  const savings = Math.max(0, item.mrp - item.price);

                  return (
                    <Pressable
                      key={item.id}
                      style={[styles.productCard, { width: '48.2%', borderRadius: rs(14), padding: rs(8) }]}
                      onPress={() => setSelectedProduct(item)}>
                      <View style={[styles.productThumb, { height: rs(96), borderRadius: rs(12) }]}>
                        <Text style={{ fontSize: rf(42) }}>{item.emoji}</Text>
                        {qty === 0 ? (
                          <Pressable
                            style={[styles.addBtn, { paddingHorizontal: rs(12), paddingVertical: rs(5), borderRadius: rs(8) }]}
                            onPress={(e) => {
                              e.stopPropagation();
                              onUpdateQty(item.id, 1);
                            }}>
                            <Text style={[styles.addBtnText, { fontSize: rf(11) }]}>
                              {lang === 'ta' ? 'சேர்' : 'ADD'}
                            </Text>
                          </Pressable>
                        ) : (
                          <View style={[styles.stepper, { paddingHorizontal: rs(8), paddingVertical: rs(4), borderRadius: rs(8), gap: rs(8) }]}>
                            <Pressable
                              onPress={(e) => {
                                e.stopPropagation();
                                onUpdateQty(item.id, -1);
                              }}>
                              <Text style={[styles.stepperText, { fontSize: rf(12) }]}>-</Text>
                            </Pressable>
                            <Text style={[styles.stepperText, { fontSize: rf(11) }]}>{qty}</Text>
                            <Pressable
                              onPress={(e) => {
                                e.stopPropagation();
                                onUpdateQty(item.id, 1);
                              }}>
                              <Text style={[styles.stepperText, { fontSize: rf(12) }]}>+</Text>
                            </Pressable>
                          </View>
                        )}
                      </View>

                      <View style={[styles.priceRow, { marginTop: rs(8) }]}>
                        <View style={[styles.greenPricePill, { paddingHorizontal: rs(6), paddingVertical: rs(2), borderRadius: rs(6) }]}>
                          <Text style={[styles.greenPriceText, { fontSize: rf(12) }]}>
                            ₹{item.price}
                          </Text>
                        </View>
                        {item.mrp > item.price && (
                          <Text style={[styles.mrpText, { fontSize: rf(10.5) }]}>
                            ₹{item.mrp}
                          </Text>
                        )}
                      </View>

                      {savings > 0 && (
                        <Text style={[styles.savingsText, { fontSize: rf(9.5), marginTop: rs(2) }]}>
                          ₹{savings} OFF
                        </Text>
                      )}

                      <Text style={[styles.productTitle, { fontSize: rf(12), marginTop: rs(4) }]} numberOfLines={2}>
                        {name}
                      </Text>
                      <Text style={[styles.productWeight, { fontSize: rf(10.5), marginTop: rs(2) }]}>
                        {weight}
                      </Text>

                      <View style={[styles.ratingRow, { marginTop: rs(4) }]}>
                        <Star size={rs(10)} color="#16A34A" fill="#16A34A" />
                        <Text style={[styles.ratingVal, { fontSize: rf(10) }]}>
                          4.8 (764) • 11 mins
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </ScrollView>
        </View>

        <CategoryFiltersModal
          visible={filterModalVisible}
          initialTab={filterInitialTab}
          filters={filters}
          matchingCount={categoryProducts.length}
          onChangeFilters={setFilters}
          onClearAll={() => setFilters(DEFAULT_CATEGORY_FILTERS)}
          onClose={() => setFilterModalVisible(false)}
        />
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
    backgroundColor: '#FFFFFF',
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  circleBtn: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
  },
  etaSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 1,
  },
  etaText: {
    color: '#7C3AED',
    fontWeight: '800',
  },
  addressText: {
    color: APP_COLORS.textMuted,
    fontWeight: '600',
    flex: 1,
  },
  breadcrumbBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  breadcrumbLink: {
    color: '#64748B',
    fontWeight: '600',
  },
  breadcrumbActive: {
    color: APP_COLORS.deepMaroon,
    fontWeight: '800',
    flex: 1,
  },
  splitMain: {
    flex: 1,
    flexDirection: 'row',
  },
  leftRailWrap: {
    flexShrink: 0,
    flexGrow: 0,
    borderRightWidth: 1,
    borderRightColor: '#E2E8F0',
    backgroundColor: '#FAFAFA',
  },
  leftRail: {
    flex: 1,
  },
  railItem: {
    alignItems: 'center',
    borderLeftWidth: 3,
    borderLeftColor: 'transparent',
  },
  railItemActive: {
    backgroundColor: '#FEF3C7',
    borderLeftColor: APP_COLORS.deepMaroon,
  },
  railIconBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  railIconBoxActive: {
    borderWidth: 1.5,
    borderColor: APP_COLORS.deepMaroon,
  },
  railLabel: {
    color: '#475569',
    fontWeight: '600',
    textAlign: 'center',
  },
  railLabelActive: {
    color: APP_COLORS.deepMaroon,
    fontWeight: '800',
  },
  rightArea: {
    flex: 1,
    minWidth: 0,
    backgroundColor: '#FFFFFF',
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  filterChipActive: {
    borderColor: APP_COLORS.deepMaroon,
    backgroundColor: '#FEF3C7',
  },
  filterChipText: {
    color: APP_COLORS.deepMaroon,
    fontWeight: '700',
  },
  filterCountBadge: {
    backgroundColor: APP_COLORS.deepMaroon,
    borderRadius: 999,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  filterCountText: {
    color: '#FFFDF7',
    fontSize: 9.5,
    fontWeight: '900',
  },
  promoStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: 'rgba(107, 18, 24, 0.14)',
    gap: 10,
  },
  promoTitle: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
  },
  promoSub: {
    color: APP_COLORS.textMuted,
    fontWeight: '600',
  },
  emptyBox: {
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyText: {
    color: APP_COLORS.textMuted,
    fontWeight: '600',
  },
  resetBtn: {
    backgroundColor: APP_COLORS.deepMaroon,
  },
  resetBtnText: {
    color: '#FFFDF7',
    fontWeight: '800',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  productCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  productThumb: {
    backgroundColor: '#FEF9E7',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  addBtn: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#16A34A',
  },
  addBtnText: {
    color: '#16A34A',
    fontWeight: '900',
  },
  stepper: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#16A34A',
  },
  stepperText: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  greenPricePill: {
    backgroundColor: '#166534',
  },
  greenPriceText: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  mrpText: {
    color: '#94A3B8',
    textDecorationLine: 'line-through',
    fontWeight: '600',
  },
  savingsText: {
    color: '#16A34A',
    fontWeight: '800',
  },
  productTitle: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
    minHeight: 32,
  },
  productWeight: {
    color: '#64748B',
    fontWeight: '600',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingVal: {
    color: '#64748B',
    fontWeight: '600',
  },
});
