import React, { useEffect, useRef } from 'react';
import { Animated, Image, StyleSheet, Text, View } from 'react-native';

import { useResponsive } from '@/utils/responsive';

interface AnachiAvatarHeaderProps {
  compact?: boolean;
  isListening?: boolean;
  isSpeaking?: boolean;
  showWaveform?: boolean;
}

const BAR_HEIGHTS = [0.45, 0.85, 0.65, 1.0, 0.7, 0.9, 0.5];

export function AnachiAvatarHeader({
  compact = false,
  isListening = false,
  isSpeaking = false,
  showWaveform = false,
}: AnachiAvatarHeaderProps) {
  const { rs, rf } = useResponsive();
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const barAnims = useRef(BAR_HEIGHTS.map(() => new Animated.Value(0.35))).current;

  const isActive = isListening || isSpeaking;

  useEffect(() => {
    if (!isActive) {
      pulseAnim.setValue(0);
      return;
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: isSpeaking ? 650 : 1100,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: isSpeaking ? 650 : 1100,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isActive, isSpeaking, pulseAnim]);

  useEffect(() => {
    if (!showWaveform && !isActive) {
      barAnims.forEach((anim) => anim.setValue(0.3));
      return;
    }

    const animations = barAnims.map((anim, index) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(anim, {
            toValue: BAR_HEIGHTS[index],
            duration: 240 + (index % 3) * 110,
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: 0.25,
            duration: 240 + (index % 3) * 110,
            useNativeDriver: true,
          }),
        ])
      )
    );

    animations.forEach((a) => a.start());
    return () => animations.forEach((a) => a.stop());
  }, [showWaveform, isActive, barAnims]);

  const avatarSize = compact ? rs(72) : rs(118);
  const glowScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.09],
  });
  const glowOpacity = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.28, 0.65],
  });

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.avatarWrapper,
          {
            width: avatarSize + rs(18),
            height: avatarSize + rs(18),
          },
        ]}>
        <Animated.View
          style={[
            styles.glowRing,
            {
              width: avatarSize + rs(16),
              height: avatarSize + rs(16),
              borderRadius: (avatarSize + rs(16)) / 2,
              opacity: isActive ? glowOpacity : 0.32,
              transform: [{ scale: isActive ? glowScale : 1 }],
            },
          ]}
        />
        <View
          style={[
            styles.avatarCircle,
            {
              width: avatarSize,
              height: avatarSize,
              borderRadius: avatarSize / 2,
            },
          ]}>
          <Image
            source={require('@/assets/images/anachi-mark-foreground.png')}
            style={styles.avatarImage}
            resizeMode="cover"
          />
        </View>
      </View>

      <View
        style={[
          styles.namePill,
          {
            marginTop: rs(compact ? 4 : 8),
            paddingHorizontal: rs(12),
            paddingVertical: rs(4),
          },
        ]}>
        <Text style={[styles.namePillText, { fontSize: rf(compact ? 11 : 12.5) }]}>
          அண்ணாச்சி AI
        </Text>
      </View>

      {(showWaveform || isActive) && (
        <View style={[styles.waveformRow, { marginTop: rs(8), height: rs(22) }]}>
          {barAnims.map((anim, idx) => (
            <Animated.View
              key={idx}
              style={[
                styles.waveBar,
                {
                  width: rs(3.5),
                  height: rs(18),
                  borderRadius: rs(2),
                  transform: [{ scaleY: anim }],
                  opacity: isSpeaking ? 1 : 0.78,
                },
              ]}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  glowRing: {
    position: 'absolute',
    backgroundColor: 'rgba(250, 204, 21, 0.25)',
    borderWidth: 1.5,
    borderColor: 'rgba(250, 204, 21, 0.7)',
  },
  avatarCircle: {
    overflow: 'hidden',
    borderWidth: 2.5,
    borderColor: '#FACC15',
    backgroundColor: '#FFFDF7',
    shadowColor: '#FACC15',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 14,
    elevation: 8,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  namePill: {
    backgroundColor: '#FACC15',
    borderRadius: 999,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  namePillText: {
    color: '#4A0404',
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  waveformRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  waveBar: {
    backgroundColor: '#FACC15',
  },
});
