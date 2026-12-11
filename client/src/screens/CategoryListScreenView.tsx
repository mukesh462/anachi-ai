import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
import { FloatingCartBar } from '@/components/cart/FloatingCartBar';
import { ImageWithSkeleton } from '@/components/ui/ImageWithSkeleton';
import { ProductGridSkeleton } from '@/components/ui/StoreSkeletonLoader';
import { APP_COLORS, APP_FONT_STYLES } from '@/constants/appTheme';
import { useUserLocation } from '@/context/LocationContext';
import { AppLang, UiProduct } from '@/data/nambaKadaiUiData';
import { ProductDetailScreenView } from '@/screens/ProductDetailScreenView';
import { catalogApi, mapApiProductToUiProduct } from '@/services/apiClient';
import { useResponsive } from '@/utils/responsive';

interface CategoryListScreenViewProps {
  title: string;
  categorySlug?: string;
  brandFilter?: string;
  lang?: AppLang;
  cart: Record<string, number>;
  onUpdateQty: (productId: string, delta: number) => void;
  onOpenCart?: () => void;
  onOpenSearch?: () => void;
  onBack: () => void;
}

export function CategoryListScreenView({
  title,
  categorySlug,
  brandFilter,
  lang = 'en',
  cart,
  onUpdateQty,
  onOpenCart,
  onOpenSearch,
  onBack,
}: CategoryListScreenViewProps) {
  const { rs, rf, wp } = useResponsive();
  const { location } = useUserLocation();
  const [products, setProducts] = useState<UiProduct[]>([]);
  const [loading, setLoading] = useState(true);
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

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await catalogApi.listProducts({
        category:
          categorySlug && categorySlug !== 'all' && categorySlug !== 'bestseller'
            ? categorySlug
            : undefined,
        search: brandFilter ? brandFilter : undefined,
        limit: 100,
      });
      let mapped = res.products.map(mapApiProductToUiProduct);
      if (brandFilter) {
        const target = brandFilter.trim().toLowerCase();
        mapped = mapped.filter(
          (p) =>
            (p.brand || '').trim().toLowerCase() === target ||
            p.en.toLowerCase().includes(target)
        );
      }
      setProducts(mapped);
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [categorySlug, brandFilter]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const filteredProducts = useMemo(() => {
    return products.filter((item) => {
      if (item.price < filters.minPrice || item.price > filters.maxPrice) {
        return false;
      }
      if (filters.weights.length > 0) {
        const weightStr = `${item.weightEn} ${item.weightTa}`.toLowerCase();
        const matchesWeight = filters.weights.some((w) =>
          weightStr.includes(w.toLowerCase())
        );
        if (!matchesWeight) return false;
      }
      return true;
    });
  }, [products, filters]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.types.length > 0) count += 1;
    if (filters.brands.length > 0) count += 1;
    if (
      filters.minPrice > PRICE_SLIDER_MIN ||
      filters.maxPrice < PRICE_SLIDER_MAX
    ) {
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

  const handleCloseDetail = useCallback(() => {
    setSelectedProduct(null);
  }, []);

  return (
    <View style={{ flex: 1 }}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.container}>
        {/* Top Header */}
        <View style={[styles.topHeader, { paddingHorizontal: wp(4), paddingVertical: rs(12) }]}>
          <Pressable
            style={[styles.circleBtn, { width: rs(36), height: rs(36), borderRadius: rs(18) }]}
            onPress={onBack}
            hitSlop={12}>
            <ChevronLeft size={rs(20)} color={APP_COLORS.white} />
          </Pressable>

          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { fontSize: rf(16) }]} numberOfLines={1}>
              {title}
            </Text>
            <View style={styles.etaSubRow}>
              <Zap size={rs(11)} color="#FACC15" fill="#FACC15" />
              <Text style={[styles.etaText, { fontSize: rf(11) }]}>
                {lang === 'ta' ? 'விரைவு டெலிவரி' : 'Fast Delivery'}
              </Text>
              {location?.shortAddress ? (
                <Text style={[styles.addressText, { fontSize: rf(11) }]} numberOfLines={1}>
                  • {location.shortAddress}
                </Text>
              ) : null}
            </View>
          </View>

          {onOpenSearch && (
            <Pressable
              style={[styles.circleBtn, { width: rs(36), height: rs(36), borderRadius: rs(18) }]}
              onPress={onOpenSearch}
              hitSlop={10}>
              <Search size={rs(18)} color={APP_COLORS.white} />
            </Pressable>
          )}
        </View>

        {/* Top Filter Section */}
        <View style={[styles.filterBarWrap, { paddingVertical: rs(10), paddingHorizontal: wp(4) }]}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: rs(8), alignItems: 'center' }}>
            <Pressable
              style={[
                styles.filterChip,
                activeFilterCount > 0 && styles.filterChipActive,
                { paddingHorizontal: rs(11), paddingVertical: rs(7), borderRadius: rs(10) },
              ]}
              onPress={() => openFilterSheet('type')}>
              <SlidersHorizontal size={rs(14)} color={APP_COLORS.deepMaroon} />
              <Text style={[styles.filterChipText, { fontSize: rf(12) }]}>
                Filters
              </Text>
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
                { paddingHorizontal: rs(11), paddingVertical: rs(7), borderRadius: rs(10) },
              ]}
              onPress={() => openFilterSheet('type')}>
              <Text style={[styles.filterChipText, { fontSize: rf(12) }]}>Type</Text>
              <ChevronDown size={rs(13)} color={APP_COLORS.deepMaroon} />
            </Pressable>

            <Pressable
              style={[
                styles.filterChip,
                filters.brands.length > 0 && styles.filterChipActive,
                { paddingHorizontal: rs(11), paddingVertical: rs(7), borderRadius: rs(10) },
              ]}
              onPress={() => openFilterSheet('brand')}>
              <Text style={[styles.filterChipText, { fontSize: rf(12) }]}>Brand</Text>
              <ChevronDown size={rs(13)} color={APP_COLORS.deepMaroon} />
            </Pressable>

            <Pressable
              style={[
                styles.filterChip,
                (filters.minPrice > PRICE_SLIDER_MIN ||
                  filters.maxPrice < PRICE_SLIDER_MAX) &&
                  styles.filterChipActive,
                { paddingHorizontal: rs(11), paddingVertical: rs(7), borderRadius: rs(10) },
              ]}
              onPress={() => openFilterSheet('price')}>
              <Text style={[styles.filterChipText, { fontSize: rf(12) }]}>Price</Text>
              <ChevronDown size={rs(13)} color={APP_COLORS.deepMaroon} />
            </Pressable>
          </ScrollView>
        </View>

        {/* Main Content */}
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            padding: wp(4),
            gap: rs(12),
            paddingBottom: rs(96),
          }}>
          {loading ? (
            <ProductGridSkeleton count={6} />
          ) : filteredProducts.length === 0 ? (
            <View style={[styles.emptyBox, { padding: rs(24), borderRadius: rs(14) }]}>
              <Text style={[styles.emptyText, { fontSize: rf(13.5) }]}>
                No products match the selected filters.
              </Text>
              <Pressable
                style={[styles.resetBtn, { marginTop: rs(12), paddingHorizontal: rs(16), paddingVertical: rs(9), borderRadius: rs(10) }]}
                onPress={() => setFilters(DEFAULT_CATEGORY_FILTERS)}>
                <Text style={[styles.resetBtnText, { fontSize: rf(12.5) }]}>
                  Clear Filters
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.grid}>
              {filteredProducts.map((item) => {
                const qty = cart[item.id] || 0;
                const name = lang === 'ta' ? item.ta : item.en;
                const weight = lang === 'ta' ? item.weightTa : item.weightEn;
                const savings = Math.max(0, item.mrp - item.price);

                return (
                  <Pressable
                    key={item.id}
                    style={[styles.card, { width: '48.2%', borderRadius: rs(14), padding: rs(10) }]}
                    onPress={() => setSelectedProduct(item)}>
                    <View style={[styles.thumbBox, { height: rs(108), borderRadius: rs(12) }]}>
                      <ImageWithSkeleton
                        uri={item.imageUrl}
                        fallbackEmoji={item.emoji}
                        emojiSize={rf(44)}
                        style={{ width: '100%', height: '100%' }}
                      />
                      {qty === 0 ? (
                        <Pressable
                          style={[styles.addBtn, { paddingHorizontal: rs(12), paddingVertical: rs(5), borderRadius: rs(8) }]}
                          onPress={(e) => {
                            e.stopPropagation();
                            onUpdateQty(item.id, 1);
                          }}>
                          <Text style={[styles.addBtnText, { fontSize: rf(11.5) }]} numberOfLines={1}>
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
                            <Text style={[styles.stepperText, { fontSize: rf(13) }]}>-</Text>
                          </Pressable>
                          <Text style={[styles.stepperText, { fontSize: rf(12) }]}>{qty}</Text>
                          <Pressable
                            onPress={(e) => {
                              e.stopPropagation();
                              onUpdateQty(item.id, 1);
                            }}>
                            <Text style={[styles.stepperText, { fontSize: rf(13) }]}>+</Text>
                          </Pressable>
                        </View>
                      )}
                    </View>

                    <View style={[styles.priceRow, { marginTop: rs(8) }]}>
                      <View style={[styles.greenPricePill, { paddingHorizontal: rs(7), paddingVertical: rs(2), borderRadius: rs(6) }]}>
                        <Text style={[styles.greenPriceText, { fontSize: rf(12.5) }]}>
                          ₹{item.price}
                        </Text>
                      </View>
                      {item.mrp > item.price && (
                        <Text style={[styles.mrpText, { fontSize: rf(11) }]}>
                          ₹{item.mrp}
                        </Text>
                      )}
                    </View>

                    {savings > 0 && (
                      <Text style={[styles.savingsText, { fontSize: rf(10), marginTop: rs(2) }]}>
                        ₹{savings} OFF
                      </Text>
                    )}

                    <Text style={[styles.cardTitle, { fontSize: rf(12.5), marginTop: rs(4) }]} numberOfLines={2}>
                      {name}
                    </Text>
                    <Text style={[styles.cardWeight, { fontSize: rf(11), marginTop: rs(2) }]}>
                      {weight}
                    </Text>

                    <View style={[styles.ratingRow, { marginTop: rs(4) }]}>
                      <Star size={rs(10)} color="#16A34A" fill="#16A34A" />
                      <Text style={[styles.ratingText, { fontSize: rf(10.5) }]}>
                        4.8 (764)
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}
        </ScrollView>

        <CategoryFiltersModal
          visible={filterModalVisible}
          initialTab={filterInitialTab}
          filters={filters}
          matchingCount={filteredProducts.length}
          onChangeFilters={setFilters}
          onClearAll={() => setFilters(DEFAULT_CATEGORY_FILTERS)}
          onClose={() => setFilterModalVisible(false)}
        />

        {onOpenCart && (
          <FloatingCartBar
            cart={cart}
            lang={lang}
            bottomOffset={rs(14)}
            onPressCart={onOpenCart}
          />
        )}
      </View>
    </SafeAreaView>

      {selectedProduct && (
        <View style={styles.overlayScreen}>
          <ProductDetailScreenView
            product={selectedProduct}
            lang={lang}
            cart={cart}
            onUpdateQty={onUpdateQty}
            onSelectProduct={setSelectedProduct}
            onOpenSearch={() => {
              setSelectedProduct(null);
              onOpenSearch?.();
            }}
            onBack={handleCloseDetail}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  overlayScreen: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 50,
  },
  safeArea: {
    flex: 1,
    backgroundColor: APP_COLORS.deepMaroon,
  },
  container: {
    flex: 1,
    backgroundColor: APP_COLORS.ivory,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: APP_COLORS.deepMaroon,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
  },
  circleBtn: {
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
  etaSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 1,
  },
  etaText: {
    color: '#FACC15',
    fontWeight: '800',
  },
  addressText: {
    color: APP_COLORS.amberSoft,
    fontWeight: '600',
    flex: 1,
  },
  filterBarWrap: {
    backgroundColor: APP_COLORS.ivory,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(107, 18, 24, 0.1)',
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: 'rgba(107, 18, 24, 0.2)',
    backgroundColor: APP_COLORS.white,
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
  emptyBox: {
    backgroundColor: APP_COLORS.white,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(107, 18, 24, 0.14)',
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
  card: {
    backgroundColor: APP_COLORS.white,
    borderWidth: 1,
    borderColor: 'rgba(107, 18, 24, 0.12)',
  },
  thumbBox: {
    backgroundColor: '#FEF9E7',
    overflow: 'hidden',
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
    color: APP_COLORS.textLightMuted,
    textDecorationLine: 'line-through',
    fontWeight: '600',
  },
  savingsText: {
    color: '#16A34A',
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
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    color: APP_COLORS.textMuted,
    fontWeight: '600',
  },
});
