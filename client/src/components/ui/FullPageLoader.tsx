import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { APP_COLORS, APP_FONT_STYLES } from '@/constants/appTheme';
import { useResponsive } from '@/utils/responsive';

interface FullPageLoaderProps {
  message?: string;
  overlay?: boolean;
}

export function FullPageLoader({
  message = 'Loading...',
  overlay = false,
}: FullPageLoaderProps) {
  const { rs, rf } = useResponsive();

  return (
    <View style={[styles.wrap, overlay && styles.overlay]}>
      <View
        style={[
          styles.card,
          {
            borderRadius: rs(18),
            paddingHorizontal: rs(26),
            paddingVertical: rs(22),
            gap: rs(12),
          },
        ]}>
        <ActivityIndicator size="large" color={APP_COLORS.deepMaroon} />
        <Text style={[styles.label, { fontSize: rf(13.5) }]}>{message}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_COLORS.ivory,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 80,
    backgroundColor: 'rgba(255, 253, 247, 0.84)',
  },
  card: {
    backgroundColor: APP_COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(107, 18, 24, 0.14)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  label: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
  },
});
