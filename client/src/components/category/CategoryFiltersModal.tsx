import React, { useMemo, useRef, useState } from 'react';
import {
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Check, X } from 'lucide-react-native';

import { APP_COLORS, APP_FONT_STYLES } from '@/constants/appTheme';
import { useResponsive } from '@/utils/responsive';

export type FilterTabKey = 'type' | 'brand' | 'price' | 'weight' | 'packaging';

export interface CategoryFilterState {
  types: string[];
  brands: string[];
  minPrice: number;
  maxPrice: number;
  weights: string[];
  packaging: string[];
}

export const PRICE_SLIDER_MIN = 0;
export const PRICE_SLIDER_MAX = 500;

export const DEFAULT_CATEGORY_FILTERS: CategoryFilterState = {
  types: [],
  brands: [],
  minPrice: PRICE_SLIDER_MIN,
  maxPrice: PRICE_SLIDER_MAX,
  weights: [],
  packaging: [],
};

const FILTER_TABS: Array<{ key: FilterTabKey; label: string }> = [
  { key: 'type', label: 'Type' },
  { key: 'brand', label: 'Brand' },
  { key: 'price', label: 'Price' },
  { key: 'weight', label: 'Weight' },
  { key: 'packaging', label: 'Packaging Type' },
];

const FILTER_OPTIONS: Record<Exclude<FilterTabKey, 'price'>, string[]> = {
  type: ['Daily Essentials', 'Organic & Fresh', 'Kitchen Staples', 'Spices & Masala'],
  brand: ['Anachi Select', 'Aachi', 'Sakthi', 'Aavin', 'India Gate'],
  weight: ['100 g', '200 g', '500 g', '1 kg', '1 L'],
  packaging: ['Pouch', 'Jar', 'Bottle', 'Loose Fresh'],
};

function PriceRangeSlider({
  minVal,
  maxVal,
  onChange,
}: {
  minVal: number;
  maxVal: number;
  onChange: (nextMin: number, nextMax: number) => void;
}) {
  const [trackWidth, setTrackWidth] = useState(200);
  const startMinRef = useRef(minVal);
  const startMaxRef = useRef(maxVal);
  const latestRef = useRef({ minVal, maxVal, trackWidth, onChange });
  latestRef.current = { minVal, maxVal, trackWidth, onChange };

  const minRatio = (minVal - PRICE_SLIDER_MIN) / (PRICE_SLIDER_MAX - PRICE_SLIDER_MIN);
  const maxRatio = (maxVal - PRICE_SLIDER_MIN) / (PRICE_SLIDER_MAX - PRICE_SLIDER_MIN);
  const leftPx = Math.max(0, Math.min(trackWidth, minRatio * trackWidth));
  const rightPx = Math.max(0, Math.min(trackWidth, maxRatio * trackWidth));

  const minPanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          startMinRef.current = latestRef.current.minVal;
        },
        onPanResponderMove: (_, gestureState) => {
          const { trackWidth: w, maxVal: curMax, onChange: emit } = latestRef.current;
          if (w <= 0) return;
          const deltaVal = Math.round((gestureState.dx / w) * (PRICE_SLIDER_MAX - PRICE_SLIDER_MIN));
          const nextMin = Math.max(
            PRICE_SLIDER_MIN,
            Math.min(curMax - 10, startMinRef.current + deltaVal)
          );
          emit(nextMin, curMax);
        },
      }),
    []
  );

  const maxPanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          startMaxRef.current = latestRef.current.maxVal;
        },
        onPanResponderMove: (_, gestureState) => {
          const { trackWidth: w, minVal: curMin, onChange: emit } = latestRef.current;
          if (w <= 0) return;
          const deltaVal = Math.round((gestureState.dx / w) * (PRICE_SLIDER_MAX - PRICE_SLIDER_MIN));
          const nextMax = Math.min(
            PRICE_SLIDER_MAX,
            Math.max(curMin + 10, startMaxRef.current + deltaVal)
          );
          emit(curMin, nextMax);
        },
      }),
    []
  );

  return (
    <View style={sliderStyles.wrap}>
      <View
        style={sliderStyles.trackArea}
        onLayout={(e) => {
          const w = e.nativeEvent.layout.width;
          if (w > 0) setTrackWidth(w);
        }}>
        <View style={sliderStyles.baseTrack} />
        <View
          style={[
            sliderStyles.activeTrack,
            {
              left: leftPx,
              width: Math.max(0, rightPx - leftPx),
            },
          ]}
        />

        {/* Min Thumb */}
        <View
          {...minPanResponder.panHandlers}
          style={[sliderStyles.thumb, { left: leftPx - 12 }]}
        />

        {/* Max Thumb */}
        <View
          {...maxPanResponder.panHandlers}
          style={[sliderStyles.thumb, { left: rightPx - 12 }]}
        />
      </View>

      <View style={sliderStyles.labelsRow}>
        <Text style={sliderStyles.boundText}>₹{PRICE_SLIDER_MIN}</Text>
        <Text style={sliderStyles.boundText}>₹{PRICE_SLIDER_MAX}</Text>
      </View>
    </View>
  );
}

interface CategoryFiltersModalProps {
  visible: boolean;
  initialTab?: FilterTabKey;
  filters: CategoryFilterState;
  matchingCount: number;
  onChangeFilters: (next: CategoryFilterState) => void;
  onClearAll: () => void;
  onClose: () => void;
}

export function CategoryFiltersModal({
  visible,
  initialTab = 'type',
  filters,
  matchingCount,
  onChangeFilters,
  onClearAll,
  onClose,
}: CategoryFiltersModalProps) {
  const { rs, rf } = useResponsive();
  const [activeTab, setActiveTab] = useState<FilterTabKey>(initialTab);

  const toggleOption = (key: Exclude<FilterTabKey, 'price'>, value: string) => {
    const fieldMap: Record<
      Exclude<FilterTabKey, 'price'>,
      keyof Omit<CategoryFilterState, 'minPrice' | 'maxPrice'>
    > = {
      type: 'types',
      brand: 'brands',
      weight: 'weights',
      packaging: 'packaging',
    };
    const field = fieldMap[key];
    const current = filters[field];
    const nextList = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value];
    onChangeFilters({ ...filters, [field]: nextList });
  };

  const hasActiveForTab = (key: FilterTabKey): boolean => {
    if (key === 'type') return filters.types.length > 0;
    if (key === 'brand') return filters.brands.length > 0;
    if (key === 'price') {
      return filters.minPrice > PRICE_SLIDER_MIN || filters.maxPrice < PRICE_SLIDER_MAX;
    }
    if (key === 'weight') return filters.weights.length > 0;
    return filters.packaging.length > 0;
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { borderTopLeftRadius: rs(22), borderTopRightRadius: rs(22) }]}>
          <View style={styles.handleBar} />

          {/* Sheet Header */}
          <View style={[styles.sheetHeader, { paddingHorizontal: rs(16), paddingVertical: rs(12) }]}>
            <Text style={[styles.sheetTitle, { fontSize: rf(17) }]}>Filters</Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <X size={rs(20)} color={APP_COLORS.deepMaroon} />
            </Pressable>
          </View>

          {/* Split Body */}
          <View style={styles.splitBody}>
            {/* Left Tabs */}
            <View style={styles.leftTabs}>
              {FILTER_TABS.map((tab) => {
                const isActive = activeTab === tab.key;
                const hasDot = hasActiveForTab(tab.key);
                return (
                  <Pressable
                    key={tab.key}
                    style={[
                      styles.leftTabItem,
                      isActive && styles.leftTabItemActive,
                      { paddingHorizontal: rs(12), paddingVertical: rs(14) },
                    ]}
                    onPress={() => setActiveTab(tab.key)}>
                    <Text
                      style={[
                        styles.leftTabText,
                        isActive && styles.leftTabTextActive,
                        { fontSize: rf(12.5) },
                      ]}>
                      {tab.label}
                    </Text>
                    {hasDot && <View style={styles.activeDot} />}
                  </Pressable>
                );
              })}
            </View>

            {/* Right Options */}
            <ScrollView
              style={styles.rightPane}
              contentContainerStyle={{ padding: rs(16), gap: rs(12) }}>
              {activeTab === 'price' ? (
                <View style={{ gap: rs(12) }}>
                  <Text style={[styles.priceLabel, { fontSize: rf(13.5) }]}>
                    Select Price Range
                  </Text>
                  <Text style={[styles.priceRangeVal, { fontSize: rf(16) }]}>
                    ₹{filters.minPrice} - ₹{filters.maxPrice}
                  </Text>

                  <PriceRangeSlider
                    minVal={filters.minPrice}
                    maxVal={filters.maxPrice}
                    onChange={(minPrice, maxPrice) =>
                      onChangeFilters({ ...filters, minPrice, maxPrice })
                    }
                  />
                </View>
              ) : (
                FILTER_OPTIONS[activeTab].map((option) => {
                  const fieldMap: Record<
                    Exclude<FilterTabKey, 'price'>,
                    keyof Omit<CategoryFilterState, 'minPrice' | 'maxPrice'>
                  > = {
                    type: 'types',
                    brand: 'brands',
                    weight: 'weights',
                    packaging: 'packaging',
                  };
                  const checked = filters[fieldMap[activeTab]].includes(option);

                  return (
                    <Pressable
                      key={option}
                      style={[styles.optionRow, { paddingVertical: rs(6) }]}
                      onPress={() => toggleOption(activeTab, option)}>
                      <Text
                        style={[
                          styles.optionText,
                          checked && styles.optionTextActive,
                          { fontSize: rf(13.5) },
                        ]}>
                        {option}
                      </Text>
                      <View
                        style={[
                          styles.checkbox,
                          checked && styles.checkboxChecked,
                          { width: rs(20), height: rs(20), borderRadius: rs(5) },
                        ]}>
                        {checked && <Check size={rs(13)} color="#FFFFFF" />}
                      </View>
                    </Pressable>
                  );
                })
              )}
            </ScrollView>
          </View>

          {/* Bottom Actions */}
          <View style={[styles.footerActions, { padding: rs(14), gap: rs(10) }]}>
            <Pressable
              style={[styles.clearBtn, { flex: 1, paddingVertical: rs(12), borderRadius: rs(12) }]}
              onPress={onClearAll}>
              <Text style={[styles.clearBtnText, { fontSize: rf(14) }]}>
                Clear all
              </Text>
            </Pressable>

            <Pressable
              style={[styles.applyBtn, { flex: 1.4, paddingVertical: rs(12), borderRadius: rs(12) }]}
              onPress={onClose}>
              <Text style={[styles.applyBtnText, { fontSize: rf(14) }]}>
                Show {matchingCount} products
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const sliderStyles = StyleSheet.create({
  wrap: {
    paddingTop: 10,
    paddingHorizontal: 10,
  },
  trackArea: {
    height: 36,
    justifyContent: 'center',
    position: 'relative',
  },
  baseTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E2E8F0',
  },
  activeTrack: {
    position: 'absolute',
    height: 4,
    borderRadius: 2,
    backgroundColor: APP_COLORS.deepMaroon,
  },
  thumb: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: APP_COLORS.deepMaroon,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  labelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  boundText: {
    fontSize: 11.5,
    color: '#64748B',
    fontWeight: '600',
  },
});

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    maxHeight: '76%',
  },
  handleBar: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    marginTop: 8,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  sheetTitle: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
  },
  splitBody: {
    flexDirection: 'row',
    minHeight: 300,
    maxHeight: 400,
  },
  leftTabs: {
    width: '36%',
    borderRightWidth: 1,
    borderRightColor: '#E2E8F0',
    backgroundColor: '#FAFAFA',
  },
  leftTabItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  leftTabItemActive: {
    backgroundColor: '#FEF3C7',
    borderLeftWidth: 3,
    borderLeftColor: APP_COLORS.deepMaroon,
  },
  leftTabText: {
    color: '#475569',
    fontWeight: '600',
    flex: 1,
  },
  leftTabTextActive: {
    color: APP_COLORS.deepMaroon,
    fontWeight: '800',
  },
  activeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#DC2626',
  },
  rightPane: {
    flex: 1,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  optionText: {
    color: '#334155',
    fontWeight: '600',
  },
  optionTextActive: {
    color: APP_COLORS.deepMaroon,
    fontWeight: '800',
  },
  checkbox: {
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  checkboxChecked: {
    backgroundColor: APP_COLORS.deepMaroon,
    borderColor: APP_COLORS.deepMaroon,
  },
  priceLabel: {
    color: '#475569',
    fontWeight: '600',
  },
  priceRangeVal: {
    color: APP_COLORS.deepMaroon,
    fontWeight: '900',
  },
  footerActions: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  clearBtn: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearBtnText: {
    color: APP_COLORS.deepMaroon,
    fontWeight: '800',
  },
  applyBtn: {
    backgroundColor: APP_COLORS.deepMaroon,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyBtnText: {
    color: '#FFFDF7',
    fontWeight: '800',
  },
});
