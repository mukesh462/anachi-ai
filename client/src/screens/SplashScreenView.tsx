import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Image,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  APP_COLORS,
  APP_CONFIG,
  APP_FONT_STYLES,
} from '@/constants/appTheme';
import { useResponsive } from '@/utils/responsive';

interface SplashScreenViewProps {
  onFinish?: () => void;
}

export function SplashScreenView({ onFinish }: SplashScreenViewProps) {
  const { rs, rf, wp, hp } = useResponsive();

  const logoScale = useRef(new Animated.Value(0.65)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const glowScale = useRef(new Animated.Value(1)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(logoScale, {
        toValue: 1,
        friction: 6,
        tension: 65,
        useNativeDriver: true,
      }),
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();

    const glowLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(glowScale, {
          toValue: 1.14,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(glowScale, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    glowLoop.start();

    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 2400,
      easing: Easing.linear,
      useNativeDriver: false,
    }).start();

    const timer = setTimeout(() => {
      onFinish?.();
    }, 2400);

    return () => {
      clearTimeout(timer);
      glowLoop.stop();
    };
  }, [logoScale, logoOpacity, glowScale, progressAnim, onFinish]);

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  const logoSize = rs(104);
  const glowSize = rs(126);

  return (
    <SafeAreaView
      style={[
        styles.container,
        { paddingHorizontal: wp(6), paddingVertical: hp(2.5) },
      ]}
      edges={['top', 'bottom', 'left', 'right']}>
      <View style={{ height: hp(3) }} />

      {/* Center Brand Emblem */}
      <Animated.View
        style={[
          styles.centerBlock,
          {
            opacity: logoOpacity,
            transform: [{ scale: logoScale }],
          },
        ]}>
        <View style={[styles.emblemWrap, { marginBottom: hp(2.6) }]}>
          <Animated.View
            style={[
              styles.glowAura,
              {
                width: glowSize,
                height: glowSize,
                borderRadius: rs(38),
                transform: [{ scale: glowScale }],
              },
            ]}
          />
          <View
            style={[
              styles.logoOuter,
              {
                width: logoSize,
                height: logoSize,
                borderRadius: rs(30),
                padding: rs(4),
              },
            ]}>
            <View style={[styles.logoInner, { borderRadius: rs(26) }]}>
              <Image
                source={require('@/assets/images/anachi-mark-foreground.png')}
                style={styles.logoImage}
                resizeMode="contain"
              />
            </View>
          </View>
        </View>

        <View
          style={[
            styles.brandBadge,
            {
              paddingLeft: rs(14),
              paddingRight: rs(5),
              paddingVertical: rs(5),
              marginBottom: hp(1.8),
              gap: rs(10),
            },
          ]}>
          <Text style={[styles.brandBadgeText, { fontSize: rf(11) }]}>
            {APP_CONFIG.badgeLabel}
          </Text>
          <View style={styles.badgeDivider} />
          <View
            style={[
              styles.aiPill,
              { paddingHorizontal: rs(10), paddingVertical: rs(4) },
            ]}>
            <Text style={[styles.aiPillText, { fontSize: rf(10.5) }]}>
              ✨ {APP_CONFIG.aiNameEn.toUpperCase()}
            </Text>
          </View>
        </View>

        <Text style={[styles.titleTa, { fontSize: rf(32) }]}>
          {APP_CONFIG.nameTa}
        </Text>
        <Text
          style={[
            styles.taglineTa,
            {
              fontSize: rf(13),
              marginTop: hp(1),
              maxWidth: wp(74),
              lineHeight: rf(20),
            },
          ]}>
          {APP_CONFIG.taglineTa}
        </Text>
      </Animated.View>

      {/* Bottom Progress Bar */}
      <View
        style={[
          styles.bottomBlock,
          { width: wp(68), maxWidth: 320, gap: rs(8), paddingBottom: hp(2.5) },
        ]}>
        <View style={[styles.progressTrack, { height: rs(6) }]}>
          <Animated.View
            style={[styles.progressFill, { width: progressWidth }]}
          />
        </View>
        <Text style={[styles.loadingText, { fontSize: rf(11) }]}>
          தயாராகிறது...
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: APP_COLORS.deepMaroon,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  centerBlock: {
    alignItems: 'center',
  },
  emblemWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  glowAura: {
    position: 'absolute',
    backgroundColor: APP_COLORS.gold,
    opacity: 0.28,
  },
  logoOuter: {
    backgroundColor: APP_COLORS.gold,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 10,
  },
  logoInner: {
    flex: 1,
    backgroundColor: APP_COLORS.deepMaroon,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  brandBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(74, 9, 14, 0.85)',
    borderWidth: 1.2,
    borderColor: APP_COLORS.goldBorder,
    borderRadius: 999,
    shadowColor: APP_COLORS.gold,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  brandBadgeText: {
    ...APP_FONT_STYLES.badge,
    color: APP_COLORS.amberLight,
    fontWeight: '800',
    letterSpacing: 1.3,
  },
  badgeDivider: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: APP_COLORS.gold,
  },
  aiPill: {
    backgroundColor: APP_COLORS.darkMaroon,
    borderWidth: 1,
    borderColor: APP_COLORS.gold,
    borderRadius: 999,
  },
  aiPillText: {
    ...APP_FONT_STYLES.badge,
    color: APP_COLORS.gold,
    letterSpacing: 0.8,
  },
  titleTa: {
    ...APP_FONT_STYLES.displayTitle,
    color: APP_COLORS.gold,
  },
  taglineTa: {
    ...APP_FONT_STYLES.subheading,
    color: APP_COLORS.amberLight,
    opacity: 0.92,
    textAlign: 'center',
  },
  bottomBlock: {
    alignItems: 'center',
  },
  progressTrack: {
    width: '100%',
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: APP_COLORS.gold,
    borderRadius: 999,
  },
  loadingText: {
    ...APP_FONT_STYLES.caption,
    color: APP_COLORS.amberSoft,
  },
});
