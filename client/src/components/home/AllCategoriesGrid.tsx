import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ImageWithSkeleton } from '@/components/ui/ImageWithSkeleton';

import { APP_COLORS, APP_FONT_STYLES } from '@/constants/appTheme';
import {
  AppLang,
  HOME_CATEGORIES,
  UI_TRANSLATIONS,
  UiCategory,
} from '@/data/nambaKadaiUiData';
import { useResponsive } from '@/utils/responsive';

interface AllCategoriesGridProps {
  lang: AppLang;
  categories?: UiCategory[];
  onSelectCategory: (target: UiCategory['target'], slug?: string) => void;
}

export function AllCategoriesGrid({
  lang,
  categories,
  onSelectCategory,
}: AllCategoriesGridProps) {
  const { rs, rf } = useResponsive();
  const t = UI_TRANSLATIONS[lang];
  const displayCategories =
    categories && categories.length > 0 ? categories : HOME_CATEGORIES;

  return (
    <View style={{ gap: rs(8) }}>
      <Text style={[styles.title, { fontSize: rf(13.5) }]}>
        {t.shopByCatTitle}
      </Text>
      <View style={[styles.grid, { gap: rs(8) }]}>
        {displayCategories.map((cat) => (
          <Pressable
            key={cat.id}
            style={styles.item}
            onPress={() => onSelectCategory(cat.target, cat.slug)}>
            <View
              style={[
                styles.iconBox,
                {
                  height: rs(58),
                  borderRadius: rs(12),
                  backgroundColor: cat.bg,
                  overflow: 'hidden',
                },
              ]}>
              <ImageWithSkeleton
                uri={cat.imageUrl}
                fallbackEmoji={cat.emoji}
                emojiSize={rf(24)}
                style={{ width: '100%', height: '100%' }}
              />
            </View>
            <Text
              style={[styles.label, { fontSize: rf(9.5), marginTop: rs(4) }]}
              numberOfLines={1}>
              {lang === 'ta' ? cat.ta : cat.en}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  item: {
    width: '22.5%',
    alignItems: 'center',
  },
  iconBox: {
    width: '100%',
    borderWidth: 1,
    borderColor: 'rgba(244, 196, 48, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
    textAlign: 'center',
  },
});
