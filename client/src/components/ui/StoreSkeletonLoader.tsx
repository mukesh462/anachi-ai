import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { useResponsive } from '@/utils/responsive';

function usePulseOpacity() {
  const pulse = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.95,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.45,
          duration: 700,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return pulse;
}

export function HomeFeedSkeleton() {
  const { rs } = useResponsive();
  const opacity = usePulseOpacity();

  return (
    <Animated.View style={{ gap: rs(18), opacity }}>
      {/* Horizontal Product Row Skeleton */}
      <View style={{ gap: rs(10) }}>
        <View style={[styles.block, { width: '52%', height: rs(16), borderRadius: rs(6) }]} />
        <View style={styles.row}>
          {[0, 1, 2].map((idx) => (
            <View
              key={idx}
              style={[styles.cardSkeleton, { width: rs(118), borderRadius: rs(14), padding: rs(8), gap: rs(8) }]}>
              <View style={[styles.block, { height: rs(58), borderRadius: rs(10) }]} />
              <View style={[styles.block, { width: '85%', height: rs(11), borderRadius: rs(4) }]} />
              <View style={[styles.block, { width: '55%', height: rs(10), borderRadius: rs(4) }]} />
              <View style={[styles.block, { width: '100%', height: rs(22), borderRadius: rs(7) }]} />
            </View>
          ))}
        </View>
      </View>

      {/* Categories Grid Skeleton */}
      <View style={{ gap: rs(10) }}>
        <View style={[styles.block, { width: '44%', height: rs(16), borderRadius: rs(6) }]} />
        <View style={styles.catGrid}>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => (
            <View key={idx} style={{ width: '23%', gap: rs(6), alignItems: 'center' }}>
              <View style={[styles.block, { width: '100%', height: rs(56), borderRadius: rs(12) }]} />
              <View style={[styles.block, { width: '75%', height: rs(9), borderRadius: rs(4) }]} />
            </View>
          ))}
        </View>
      </View>
    </Animated.View>
  );
}

export function ProductGridSkeleton({ count = 6 }: { count?: number }) {
  const { rs } = useResponsive();
  const opacity = usePulseOpacity();

  return (
    <Animated.View style={[styles.gridWrap, { opacity }]}>
      {Array.from({ length: count }).map((_, idx) => (
        <View
          key={idx}
          style={[
            styles.cardSkeleton,
            { width: '48.2%', borderRadius: rs(14), padding: rs(10), gap: rs(8) },
          ]}>
          <View style={[styles.block, { height: rs(108), borderRadius: rs(12) }]} />
          <View style={[styles.block, { width: '40%', height: rs(16), borderRadius: rs(6) }]} />
          <View style={[styles.block, { width: '90%', height: rs(12), borderRadius: rs(4) }]} />
          <View style={[styles.block, { width: '50%', height: rs(10), borderRadius: rs(4) }]} />
          <View style={[styles.block, { width: '100%', height: rs(30), borderRadius: rs(8) }]} />
        </View>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  block: {
    backgroundColor: '#EFE6D5',
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  cardSkeleton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFE6D5',
  },
});
