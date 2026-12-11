import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  APP_COLORS,
  APP_FONT_STYLES,
  APP_RADII,
} from '@/constants/appTheme';
import { AppLang, UI_TRANSLATIONS } from '@/data/nambaKadaiUiData';
import { HomePromoBanner } from '@/services/apiClient';
import { useResponsive } from '@/utils/responsive';

interface PromoBannerCardProps {
  lang: AppLang;
  promoBanner?: HomePromoBanner | null;
}

export function PromoBannerCard({ lang, promoBanner }: PromoBannerCardProps) {
  const { rs, rf } = useResponsive();
  const t = UI_TRANSLATIONS[lang];

  const badge = promoBanner
    ? lang === 'ta'
      ? promoBanner.badgeTa
      : promoBanner.badgeEn
    : t.promoBadge;
  const title = promoBanner
    ? lang === 'ta'
      ? promoBanner.titleTa
      : promoBanner.titleEn
    : t.promoTitle;
  const subtitle = promoBanner
    ? lang === 'ta'
      ? promoBanner.subtitleTa
      : promoBanner.subtitleEn
    : t.promoSub;

  return (
    <View
      style={[
        styles.banner,
        {
          borderRadius: rs(18),
          padding: rs(14),
          gap: rs(10),
        },
      ]}>
      <View style={styles.decorCircle} />
      <View style={{ flex: 1, gap: rs(4) }}>
        <View
          style={[
            styles.badge,
            { paddingHorizontal: rs(9), paddingVertical: rs(2.5) },
          ]}>
          <Text style={[styles.badgeText, { fontSize: rf(9) }]}>
            {badge}
          </Text>
        </View>
        <Text style={[styles.title, { fontSize: rf(14) }]}>
          {title}
        </Text>
        <Text style={[styles.sub, { fontSize: rf(10.5) }]}>
          {subtitle}
        </Text>
      </View>

      <View
        style={[
          styles.emojiBox,
          { width: rs(48), height: rs(48), borderRadius: rs(14) },
        ]}>
        <Text style={{ fontSize: rf(24) }}>🍛</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: APP_COLORS.deepMaroon,
    borderWidth: 1,
    borderColor: APP_COLORS.warmGold,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
    shadowColor: APP_COLORS.darkMaroon,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 4,
  },
  decorCircle: {
    position: 'absolute',
    right: -18,
    bottom: -18,
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: 'rgba(255, 215, 0, 0.14)',
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: APP_COLORS.gold,
    borderRadius: APP_RADII.pill,
  },
  badgeText: {
    ...APP_FONT_STYLES.badge,
    color: APP_COLORS.deepMaroon,
    letterSpacing: 0.5,
  },
  title: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.white,
  },
  sub: {
    ...APP_FONT_STYLES.body,
    color: APP_COLORS.amberSoft,
  },
  emojiBox: {
    backgroundColor: APP_COLORS.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
