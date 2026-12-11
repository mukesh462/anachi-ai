import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Image, ImageContentFit } from 'expo-image';

import { API_BASE_URL } from '@/services/apiClient';

interface ImageWithSkeletonProps {
  uri?: string;
  fallbackEmoji?: string;
  emojiSize?: number;
  style?: StyleProp<ViewStyle>;
  contentFit?: ImageContentFit;
}

export function ImageWithSkeleton({
  uri,
  fallbackEmoji = '🛒',
  emojiSize = 26,
  style,
  contentFit = 'cover',
}: ImageWithSkeletonProps) {
  const resolvedUri = useMemo(() => {
    if (!uri) return undefined;
    const serverOrigin = API_BASE_URL.replace(/\/api\/?$/, '');
    if (uri.startsWith('/')) {
      return `${serverOrigin}${uri}`;
    }
    if (uri.startsWith(serverOrigin)) return uri;
    if (uri.startsWith('http://') || uri.startsWith('https://')) {
      return uri;
    }
    return uri;
  }, [uri]);

  const [loading, setLoading] = useState(Boolean(resolvedUri));
  const [hasError, setHasError] = useState(false);
  const pulseAnim = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    setLoading(Boolean(resolvedUri));
    setHasError(false);
  }, [resolvedUri]);

  useEffect(() => {
    if (!loading) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 650,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.45,
          duration: 650,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [loading, pulseAnim]);

  if (!resolvedUri || hasError) {
    return (
      <View style={[styles.center, style]}>
        <Text style={{ fontSize: emojiSize }}>{fallbackEmoji}</Text>
      </View>
    );
  }

  return (
    <View style={[styles.wrapper, style]}>
      <Image
        source={{ uri: resolvedUri }}
        style={styles.image}
        contentFit={contentFit}
        transition={200}
        onLoad={() => setLoading(false)}
        onError={() => {
          setLoading(false);
          setHasError(true);
        }}
      />
      {loading && (
        <Animated.View
          pointerEvents="none"
          style={[styles.skeleton, { opacity: pulseAnim }]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#FEF9E7',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  skeleton: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#F3E8D2',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
