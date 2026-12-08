import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  APP_COLORS,
  APP_CONFIG,
  APP_FONT_STYLES,
  APP_RADII,
} from '@/constants/appTheme';
import { useResponsive } from '@/utils/responsive';

interface WelcomeScreenViewProps {
  onGetStarted?: () => void;
}

interface OrbitNode {
  emoji: string;
  bg: string;
  angleDeg: number;
  ring: 'inner' | 'middle' | 'outer';
}

const ORBIT_NODES: OrbitNode[] = [
  { emoji: '🌾', bg: '#FEF3C7', angleDeg: 0, ring: 'inner' },
  { emoji: '🥛', bg: '#EFF6FF', angleDeg: 120, ring: 'inner' },
  { emoji: '🧈', bg: '#FEF9C3', angleDeg: 240, ring: 'inner' },
  { emoji: '🌶️', bg: '#FEE2E2', angleDeg: 60, ring: 'middle' },
  { emoji: '🍅', bg: '#FEF2F2', angleDeg: 180, ring: 'middle' },
  { emoji: '🧅', bg: '#FCE7F3', angleDeg: 300, ring: 'middle' },
  { emoji: '🥥', bg: '#ECFDF5', angleDeg: 45, ring: 'outer' },
  { emoji: '🍚', bg: '#FFF7ED', angleDeg: 135, ring: 'outer' },
  { emoji: '🍋', bg: '#FEFCE8', angleDeg: 225, ring: 'outer' },
  { emoji: '🥬', bg: '#DCFCE7', angleDeg: 315, ring: 'outer' },
];

export function WelcomeScreenView({ onGetStarted }: WelcomeScreenViewProps) {
  const { rs, rf, wp, hp } = useResponsive();
  const [lang, setLang] = useState<'ta' | 'en'>('en');

  const orbitRotate = useRef(new Animated.Value(0)).current;
  const fadeUp = useRef(new Animated.Value(0)).current;
  const glowPulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeUp, {
      toValue: 1,
      duration: 600,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    const loop = Animated.loop(
      Animated.timing(orbitRotate, {
        toValue: 1,
        duration: 36000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    loop.start();

    const glowLoop = Animated.loop(
      Animated.timing(glowPulse, {
        toValue: 1,
        duration: 2600,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      })
    );
    glowLoop.start();

    return () => {
      loop.stop();
      glowLoop.stop();
    };
  }, [orbitRotate, fadeUp, glowPulse]);

  const spin = orbitRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const counterSpin = orbitRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '-360deg'],
  });

  const outerSize = Math.min(wp(86), rs(340));
  const middleSize = outerSize * 0.81;
  const innerSize = outerSize * 0.62;
  const centerSize = Math.min(rs(136), outerSize * 0.38);
  const nodeSize = Math.min(rs(48), outerSize * 0.125);

  const pulseSize = centerSize + rs(10);
  const pulseScale = glowPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, outerSize / pulseSize],
  });
  const pulseOpacity = glowPulse.interpolate({
    inputRange: [0, 0.12, 1],
    outputRange: [0.85, 0.65, 0],
  });

  const getRingRadius = (ring: OrbitNode['ring']) => {
    if (ring === 'inner') return innerSize / 2;
    if (ring === 'middle') return middleSize / 2;
    return outerSize / 2;
  };

  return (
    <SafeAreaView
      style={[
        styles.container,
        { paddingHorizontal: wp(6), paddingVertical: hp(2) },
      ]}
      edges={['top', 'bottom', 'left', 'right']}>
      {/* Subtle Top Language Switch */}
      <View style={styles.topRow}>
        <Pressable
          style={[
            styles.langPill,
            { paddingHorizontal: rs(12), paddingVertical: rs(5) },
          ]}
          onPress={() => setLang((prev) => (prev === 'en' ? 'ta' : 'en'))}>
          <Text style={[styles.langPillText, { fontSize: rf(11) }]}>
            {lang === 'en' ? 'தமிழ்' : 'EN'}
          </Text>
        </Pressable>
      </View>

      {/* Concentric Orbit Graphic */}
      <View style={[styles.orbitStage, { height: outerSize + rs(24) }]}>
        {/* Orbit Rings */}
        <View
          style={[
            styles.orbitRing,
            {
              width: outerSize,
              height: outerSize,
              borderRadius: outerSize / 2,
            },
          ]}
        />
        <View
          style={[
            styles.orbitRing,
            {
              width: middleSize,
              height: middleSize,
              borderRadius: middleSize / 2,
            },
          ]}
        />
        <View
          style={[
            styles.orbitRing,
            {
              width: innerSize,
              height: innerSize,
              borderRadius: innerSize / 2,
            },
          ]}
        />

        <Animated.View
          style={[
            styles.pulseRing,
            {
              width: pulseSize,
              height: pulseSize,
              borderRadius: pulseSize / 2,
              opacity: pulseOpacity,
              transform: [{ scale: pulseScale }],
            },
          ]}
        />

        {/* Rotating Orbit Nodes */}
        <Animated.View
          style={[
            styles.orbitRotator,
            {
              width: outerSize,
              height: outerSize,
              transform: [{ rotate: spin }],
            },
          ]}>
          {ORBIT_NODES.map((node, idx) => {
            const rad = (node.angleDeg * Math.PI) / 180;
            const r = getRingRadius(node.ring);
            const cx = outerSize / 2 + r * Math.cos(rad) - nodeSize / 2;
            const cy = outerSize / 2 + r * Math.sin(rad) - nodeSize / 2;

            return (
              <Animated.View
                key={idx}
                style={[
                  styles.orbitNode,
                  {
                    width: nodeSize,
                    height: nodeSize,
                    borderRadius: nodeSize / 2,
                    backgroundColor: node.bg,
                    left: cx,
                    top: cy,
                    transform: [{ rotate: counterSpin }],
                  },
                ]}>
                <Text style={{ fontSize: rf(26) }}>{node.emoji}</Text>
              </Animated.View>
            );
          })}
        </Animated.View>

        {/* Center Brand Core */}
        <View
          style={[
            styles.centerCore,
            {
              width: centerSize,
              height: centerSize,
              borderRadius: centerSize / 2,
              padding: rs(3),
            },
          ]}>
          <View
            style={[
              styles.centerCoreInner,
              { borderRadius: (centerSize - rs(6)) / 2 },
            ]}>
            <Image
              source={require('@/assets/images/anachi-mark-foreground.png')}
              style={styles.centerLogo}
              resizeMode="contain"
            />
          </View>
        </View>
      </View>

      {/* Bottom Copy + CTA */}
      <Animated.View
        style={[
          styles.bottomSection,
          {
            opacity: fadeUp,
            paddingBottom: hp(2),
            gap: hp(1.2),
          },
        ]}>
        <Text style={[styles.brandOverline, { fontSize: rf(13) }]}>
          {lang === 'en' ? APP_CONFIG.nameEn : APP_CONFIG.nameTa} ✨
        </Text>

        <View style={styles.headlineWrap}>
          <Text style={[styles.headlineMain, { fontSize: rf(28) }]}>
            {lang === 'en' ? 'Fresh Groceries' : 'புதிய மளிகைப் பொருட்கள்'}
          </Text>
          <Text style={[styles.headlineAccent, { fontSize: rf(28) }]}>
            {lang === 'en' ? 'Start Here' : 'இங்கிருந்து தொடங்குங்கள்'}
          </Text>
        </View>

        <Pressable
          style={[
            styles.ctaButton,
            {
              paddingVertical: rs(16),
              borderRadius: APP_RADII.pill,
              marginTop: hp(1.5),
            },
          ]}
          onPress={onGetStarted}>
          <Text style={[styles.ctaText, { fontSize: rf(15) }]}>
            {lang === 'en' ? 'Get Started' : 'தொடங்குங்கள்'}
          </Text>
        </Pressable>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: APP_COLORS.ivory,
    justifyContent: 'space-between',
  },
  topRow: {
    width: '100%',
    alignItems: 'flex-end',
  },
  langPill: {
    backgroundColor: APP_COLORS.white,
    borderWidth: 1,
    borderColor: APP_COLORS.maroonBorder,
    borderRadius: APP_RADII.pill,
  },
  langPillText: {
    ...APP_FONT_STYLES.caption,
    color: APP_COLORS.deepMaroon,
    fontWeight: '700',
  },
  orbitStage: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRing: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: 'rgba(244, 196, 48, 0.95)',
    shadowColor: APP_COLORS.gold,
    shadowOpacity: 0.7,
    shadowRadius: 12,
  },
  orbitRing: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: 'rgba(107, 18, 24, 0.22)',
  },
  orbitRotator: {
    position: 'absolute',
  },
  orbitNode: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: APP_COLORS.white,
    shadowColor: APP_COLORS.deepMaroon,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  centerCore: {
    backgroundColor: APP_COLORS.gold,
    shadowColor: APP_COLORS.deepMaroon,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
  },
  centerCoreInner: {
    flex: 1,
    backgroundColor: APP_COLORS.deepMaroon,
    overflow: 'hidden',
  },
  centerLogo: {
    width: '100%',
    height: '100%',
  },
  bottomSection: {
    width: '100%',
    alignItems: 'center',
  },
  brandOverline: {
    ...APP_FONT_STYLES.caption,
    color: APP_COLORS.textMuted,
    letterSpacing: 0.5,
  },
  headlineWrap: {
    alignItems: 'center',
  },
  headlineMain: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
    textAlign: 'center',
  },
  headlineAccent: {
    ...APP_FONT_STYLES.displayTitle,
    color: APP_COLORS.maroon,
    textAlign: 'center',
  },
  ctaButton: {
    width: '100%',
    backgroundColor: APP_COLORS.deepMaroon,
    borderWidth: 1.5,
    borderColor: APP_COLORS.warmGold,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: APP_COLORS.deepMaroon,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
    elevation: 6,
  },
  ctaText: {
    ...APP_FONT_STYLES.button,
    color: APP_COLORS.gold,
  },
});
