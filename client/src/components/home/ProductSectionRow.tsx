import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ImageWithSkeleton } from '@/components/ui/ImageWithSkeleton';

import { APP_COLORS, APP_FONT_STYLES } from '@/constants/appTheme';
import { AppLang, UiProduct } from '@/data/nambaKadaiUiData';
import { useResponsive } from '@/utils/responsive';

interface ProductSectionRowProps {
  title: string;
  subtitle?: string;
  badgeText: string;
  items: UiProduct[];
  lang: AppLang;
  cart: Record<string, number>;
  onUpdateQty: (productId: string, delta: number) => void;
  onPressProduct?: (product: UiProduct) => void;
  onPressSeeAll?: () => void;
}

export function ProductSectionRow({
  title,
  subtitle,
  badgeText,
  items,
  lang,
  cart,
  onUpdateQty,
  onPressProduct,
  onPressSeeAll,
}: ProductSectionRowProps) {
  const { rs, rf } = useResponsive();
  const cardWidth = rs(126);

  return (
    <View style={{ gap: rs(8) }}>
      {/* Section Header */}
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.sectionTitle, { fontSize: rf(13.5) }]}>
            {title}
          </Text>
          {subtitle && (
            <Text style={[styles.sectionSub, { fontSize: rf(10) }]}>
              {subtitle}
            </Text>
          )}
        </View>
        <Pressable
          disabled={!onPressSeeAll}
          onPress={onPressSeeAll}
          hitSlop={8}
          style={[
            styles.badgePill,
            { paddingHorizontal: rs(10), paddingVertical: rs(3) },
          ]}>
          <Text style={[styles.badgeText, { fontSize: rf(10) }]}>
            {badgeText}
          </Text>
        </Pressable>
      </View>

      {/* Horizontal Product Cards */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.scrollRow, { gap: rs(10) }]}>
        {items.map((item) => {
          const qty = cart[item.id] || 0;
          const itemName = lang === 'ta' ? item.ta : item.en;
          const weight = lang === 'ta' ? item.weightTa : item.weightEn;
          const tag = lang === 'ta' ? item.tagTa : item.tagEn;

          return (
            <Pressable
              key={item.id}
              onPress={() => onPressProduct?.(item)}
              style={[
                styles.card,
                {
                  width: cardWidth,
                  borderRadius: rs(14),
                  padding: rs(8),
                },
              ]}>
              {tag && (
                <View
                  style={[
                    styles.tagBadge,
                    {
                      top: rs(6),
                      left: rs(6),
                      paddingHorizontal: rs(6),
                      paddingVertical: rs(2),
                    },
                  ]}>
                  <Text style={[styles.tagText, { fontSize: rf(8) }]}>
                    {tag}
                  </Text>
                </View>
              )}

              <View
                style={[
                  styles.emojiBox,
                  { height: rs(58), borderRadius: rs(10), marginBottom: rs(6), overflow: 'hidden' },
                ]}>
                <ImageWithSkeleton
                  uri={item.imageUrl}
                  fallbackEmoji={item.emoji}
                  emojiSize={rf(28)}
                  style={{ width: '100%', height: '100%' }}
                />
              </View>

              <Text
                style={[
                  styles.itemName,
                  { fontSize: rf(11), minHeight: rs(28) },
                ]}
                numberOfLines={2}>
                {itemName}
              </Text>
              <Text style={[styles.itemWeight, { fontSize: rf(9.5) }]}>
                {weight}
              </Text>

              <View
                style={[
                  styles.bottomRow,
                  { marginTop: rs(6), paddingTop: rs(6) },
                ]}>
                <View style={styles.priceWrap}>
                  <Text style={[styles.price, { fontSize: rf(11.5) }]}>
                    ₹{item.price}
                  </Text>
                  <Text style={[styles.mrp, { fontSize: rf(8.5) }]}>
                    ₹{item.mrp}
                  </Text>
                </View>

                {qty === 0 ? (
                  <Pressable
                    style={[
                      styles.addBtn,
                      {
                        paddingHorizontal: rs(8),
                        paddingVertical: rs(4),
                        borderRadius: rs(7),
                      },
                    ]}
                    onPress={(e) => {
                      e.stopPropagation();
                      onUpdateQty(item.id, 1);
                    }}>
                    <Text style={[styles.addBtnText, { fontSize: rf(9.5) }]}>
                      {lang === 'ta' ? '+ சேர்' : '+ ADD'}
                    </Text>
                  </Pressable>
                ) : (
                  <View
                    style={[
                      styles.stepper,
                      {
                        paddingHorizontal: rs(5),
                        paddingVertical: rs(3),
                        borderRadius: rs(7),
                        gap: rs(5),
                      },
                    ]}>
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        onUpdateQty(item.id, -1);
                      }}>
                      <Text style={[styles.stepperText, { fontSize: rf(11) }]}>
                        -
                      </Text>
                    </Pressable>
                    <Text style={[styles.stepperText, { fontSize: rf(10.5) }]}>
                      {qty}
                    </Text>
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        onUpdateQty(item.id, 1);
                      }}>
                      <Text style={[styles.stepperText, { fontSize: rf(11) }]}>
                        +
                      </Text>
                    </Pressable>
                  </View>
                )}
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionTitle: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
  },
  sectionSub: {
    ...APP_FONT_STYLES.body,
    color: APP_COLORS.textMuted,
    marginTop: 1,
  },
  badgePill: {
    backgroundColor: 'rgba(255, 215, 0, 0.28)',
    borderRadius: 999,
  },
  badgeText: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.maroon,
  },
  scrollRow: {
    paddingRight: 8,
  },
  card: {
    backgroundColor: APP_COLORS.white,
    borderWidth: 1,
    borderColor: 'rgba(244, 196, 48, 0.55)',
    justifyContent: 'space-between',
  },
  tagBadge: {
    position: 'absolute',
    zIndex: 2,
    backgroundColor: APP_COLORS.maroon,
    borderRadius: 5,
  },
  tagText: {
    ...APP_FONT_STYLES.badge,
    color: APP_COLORS.gold,
    letterSpacing: 0.4,
  },
  emojiBox: {
    backgroundColor: APP_COLORS.ivory,
    borderWidth: 1,
    borderColor: APP_COLORS.maroonSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemName: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
  },
  itemWeight: {
    ...APP_FONT_STYLES.body,
    color: APP_COLORS.textMuted,
    marginTop: 2,
  },
  bottomRow: {
    borderTopWidth: 1,
    borderTopColor: APP_COLORS.maroonSubtle,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  priceWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 3,
  },
  price: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.maroon,
  },
  mrp: {
    color: '#9CA3AF',
    textDecorationLine: 'line-through',
  },
  addBtn: {
    backgroundColor: APP_COLORS.gold,
    borderWidth: 1,
    borderColor: APP_COLORS.maroon,
  },
  addBtnText: {
    ...APP_FONT_STYLES.button,
    color: APP_COLORS.deepMaroon,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: APP_COLORS.maroon,
  },
  stepperText: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.gold,
  },
});
