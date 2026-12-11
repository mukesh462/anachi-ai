import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight, ShoppingCart } from 'lucide-react-native';

import { APP_COLORS, APP_FONT_STYLES } from '@/constants/appTheme';
import { useStore } from '@/context/StoreContext';
import {
  AppLang,
  UiProduct,
} from '@/data/nambaKadaiUiData';
import { useResponsive } from '@/utils/responsive';

interface FloatingCartBarProps {
  cart: Record<string, number>;
  lang?: AppLang;
  bottomOffset?: number;
  variant?: 'bar' | 'compact';
  onPressCart: () => void;
}

export function FloatingCartBar({
  cart,
  lang = 'en',
  bottomOffset,
  variant = 'bar',
  onPressCart,
}: FloatingCartBarProps) {
  const { rs, rf, wp } = useResponsive();
  const { uiProducts } = useStore();

  const productLookup = useMemo(() => {
    const map = new Map<string, UiProduct>();
    for (const ui of uiProducts) {
      map.set(ui.id, ui);
    }
    return map;
  }, [uiProducts]);

  const { totalItems, totalPrice } = useMemo(() => {
    let count = 0;
    let price = 0;
    for (const [id, qty] of Object.entries(cart)) {
      if (qty <= 0) continue;
      count += qty;
      const item = productLookup.get(id);
      if (item) {
        price += item.price * qty;
      }
    }
    return { totalItems: count, totalPrice: Math.round(price) };
  }, [cart, productLookup]);

  if (totalItems === 0) return null;

  const itemLabel =
    lang === 'ta'
      ? totalItems === 1
        ? '1 பொருள்'
        : `${totalItems} பொருட்கள்`
      : totalItems === 1
        ? '1 item'
        : `${totalItems} items`;

  if (variant === 'compact') {
    return (
      <View
        pointerEvents="box-none"
        style={[
          styles.compactWrap,
          { paddingRight: wp(3) },
          bottomOffset !== undefined ? { bottom: bottomOffset } : null,
        ]}>
        <Pressable
          style={({ pressed }) => [
            styles.compactPill,
            {
              borderRadius: rs(16),
              paddingHorizontal: rs(16),
              paddingVertical: rs(9),
              gap: rs(9),
            },
            pressed && { opacity: 0.92, transform: [{ scale: 0.97 }] },
          ]}
          onPress={onPressCart}
          accessibilityRole="button"
          accessibilityLabel={`Cart, ${itemLabel}, total ₹${totalPrice}`}>
          <ShoppingCart size={rs(18)} color="#FACC15" />
          <View>
            <Text style={[styles.compactTitle, { fontSize: rf(13) }]}>
              {lang === 'ta' ? 'கூடை' : 'Cart'}
            </Text>
            <Text style={[styles.compactSub, { fontSize: rf(10.5) }]}>
              {itemLabel}
            </Text>
          </View>
        </Pressable>
      </View>
    );
  }

  return (
    <Pressable
      style={({ pressed }) => [
        styles.bar,
        {
          left: wp(3.5),
          right: wp(3.5),
          bottom: bottomOffset ?? rs(12),
          borderRadius: rs(16),
          paddingHorizontal: rs(12),
          paddingVertical: rs(10),
        },
        pressed && { opacity: 0.94, transform: [{ scale: 0.99 }] },
      ]}
      onPress={onPressCart}
      accessibilityRole="button"
      accessibilityLabel={`View cart, ${itemLabel}, total ₹${totalPrice}`}>
      <View style={styles.leftRow}>
        <View
          style={[
            styles.iconBox,
            { width: rs(38), height: rs(38), borderRadius: rs(11) },
          ]}>
          <ShoppingCart size={rs(18)} color="#FACC15" />
        </View>
        <View>
          <Text style={[styles.countText, { fontSize: rf(11.5) }]}>
            {itemLabel}
          </Text>
          <Text style={[styles.priceText, { fontSize: rf(15) }]}>
            ₹{totalPrice}
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.viewCartPill,
          {
            paddingHorizontal: rs(13),
            paddingVertical: rs(8),
            borderRadius: rs(11),
          },
        ]}>
        <Text style={[styles.viewCartText, { fontSize: rf(13) }]}>
          {lang === 'ta' ? 'கூடையை பார்' : 'View Cart'}
        </Text>
        <ChevronRight size={rs(16)} color={APP_COLORS.deepMaroon} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    zIndex: 35,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: APP_COLORS.deepMaroon,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 215, 0, 0.55)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 10,
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBox: {
    backgroundColor: 'rgba(255, 215, 0, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: {
    color: APP_COLORS.amberSoft,
    fontWeight: '700',
  },
  priceText: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.white,
    fontWeight: '900',
  },
  viewCartPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FACC15',
  },
  viewCartText: {
    ...APP_FONT_STYLES.button,
    color: APP_COLORS.deepMaroon,
    fontWeight: '900',
  },
  compactWrap: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  compactPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: APP_COLORS.deepMaroon,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 215, 0, 0.65)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.24,
    shadowRadius: 8,
    elevation: 9,
  },
  compactTitle: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.white,
    fontWeight: '900',
    lineHeight: 16,
  },
  compactSub: {
    color: APP_COLORS.amberSoft,
    fontWeight: '700',
    lineHeight: 13,
  },
});
