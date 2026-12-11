import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MapPin, Search, ShoppingCart } from 'lucide-react-native';

import {
  APP_COLORS,
  APP_FONT_STYLES,
} from '@/constants/appTheme';
import { useAuthSession } from '@/context/AuthSessionContext';
import { useUserLocation } from '@/context/LocationContext';
import { AppLang, UI_TRANSLATIONS } from '@/data/nambaKadaiUiData';
import { useResponsive } from '@/utils/responsive';

interface HomeHeaderProps {
  lang: AppLang;
  userName?: string;
  cartCount: number;
  onPressSearch?: () => void;
  onPressCart?: () => void;
}

export function HomeHeader({
  lang,
  userName,
  cartCount,
  onPressSearch,
  onPressCart,
}: HomeHeaderProps) {
  const { rs, rf, wp } = useResponsive();
  const { session } = useAuthSession();
  const { location, isDetecting, refreshLocation } = useUserLocation();
  const [termIdx, setTermIdx] = useState(0);
  const t = UI_TRANSLATIONS[lang];

  const displayName =
    userName?.trim() ||
    session?.customer?.name?.trim() ||
    (lang === 'ta' ? 'வாடிக்கையாளர்' : 'Customer');

  const locationLabel =
    location?.shortAddress ||
    (isDetecting
      ? lang === 'ta'
        ? 'இருப்பிடம் கண்டறிகிறது...'
        : 'Detecting location...'
      : lang === 'ta'
        ? 'இருப்பிடத்தைத் தேர்ந்தெடுக்கவும்'
        : 'Tap to enable location');

  useEffect(() => {
    const timer = setInterval(() => {
      setTermIdx((prev) => (prev + 1) % 3);
    }, 2400);
    return () => clearInterval(timer);
  }, []);

  const getGreeting = () => {
    const hr = new Date().getHours();
    if (lang === 'ta') {
      if (hr < 12) return `காலை வணக்கம் ${displayName} ☀️`;
      if (hr < 17) return `மதிய வணக்கம் ${displayName} 🌤️`;
      return `மாலை வணக்கம் ${displayName} ✨`;
    }
    if (hr < 12) return `Good Morning ${displayName} ☀️`;
    if (hr < 17) return `Good Afternoon ${displayName} 🌤️`;
    return `Good Evening ${displayName} ✨`;
  };

  const searchTerm =
    lang === 'ta'
      ? ['"பிரியாணி அரிசி"', '"பசும்பால்"', '"மசாலா"'][termIdx]
      : ['"briyani rice"', '"milk"', '"masala"'][termIdx];

  return (
    <View
      style={[
        styles.header,
        {
          paddingHorizontal: wp(4),
          paddingTop: rs(10),
          paddingBottom: rs(14),
          borderBottomLeftRadius: rs(24),
          borderBottomRightRadius: rs(24),
          gap: rs(10),
        },
      ]}>
      {/* Top Row: Avatar + Greeting + Cart */}
      <View style={styles.topRow}>
        <View style={[styles.userBlock, { gap: rs(10) }]}>
          <View
            style={[
              styles.avatarOuter,
              { width: rs(36), height: rs(36), borderRadius: rs(11) },
            ]}>
            <View style={[styles.avatarInner, { borderRadius: rs(9) }]}>
              <Text style={[styles.avatarText, { fontSize: rf(14) }]}>
                {displayName.charAt(0).toUpperCase()}
              </Text>
            </View>
          </View>

          <View style={{ flex: 1 }}>
            <Text
              style={[styles.greetingText, { fontSize: rf(14) }]}
              numberOfLines={1}>
              {getGreeting()}
            </Text>
            <Pressable
              style={styles.addressRow}
              onPress={() => void refreshLocation()}
              hitSlop={6}>
              <MapPin size={rs(11)} color={APP_COLORS.gold} />
              <Text
                style={[styles.addressText, { fontSize: rf(10.5) }]}
                numberOfLines={1}>
                {locationLabel}
              </Text>
            </Pressable>
          </View>
        </View>

        <Pressable
          style={[
            styles.cartBtn,
            { width: rs(36), height: rs(36), borderRadius: rs(11) },
          ]}
          onPress={onPressCart}>
          <ShoppingCart size={rs(16)} color={APP_COLORS.deepMaroon} />
          <View
            style={[
              styles.cartBadge,
              {
                width: rs(17),
                height: rs(17),
                borderRadius: rs(9),
                top: -rs(4),
                right: -rs(4),
              },
            ]}>
            <Text style={[styles.cartBadgeText, { fontSize: rf(9) }]}>
              {cartCount}
            </Text>
          </View>
        </Pressable>
      </View>

      {/* Search Bar */}
      <Pressable
        style={[
          styles.searchBar,
          {
            borderRadius: rs(12),
            paddingHorizontal: rs(12),
            paddingVertical: rs(9),
          },
        ]}
        onPress={onPressSearch}>
        <Search size={rs(15)} color={APP_COLORS.maroon} />
        <Text style={[styles.searchPrefix, { fontSize: rf(11.5) }]}>
          {t.searchPrefix}
        </Text>
        <Text style={[styles.searchTerm, { fontSize: rf(11.5) }]}>
          {searchTerm}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: APP_COLORS.deepMaroon,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 0,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  userBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatarOuter: {
    backgroundColor: APP_COLORS.gold,
    padding: 2,
  },
  avatarInner: {
    flex: 1,
    backgroundColor: APP_COLORS.darkMaroon,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.gold,
  },
  greetingText: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.gold,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 1,
  },
  addressText: {
    ...APP_FONT_STYLES.body,
    color: APP_COLORS.amberSoft,
  },
  cartBtn: {
    backgroundColor: APP_COLORS.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBadge: {
    position: 'absolute',
    backgroundColor: APP_COLORS.maroon,
    borderWidth: 1,
    borderColor: APP_COLORS.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBadgeText: {
    ...APP_FONT_STYLES.badge,
    color: APP_COLORS.gold,
    letterSpacing: 0,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: APP_COLORS.white,
    borderWidth: 1,
    borderColor: APP_COLORS.warmGold,
    gap: 6,
  },
  searchPrefix: {
    ...APP_FONT_STYLES.body,
    color: APP_COLORS.textLightMuted,
  },
  searchTerm: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.maroon,
  },
});
