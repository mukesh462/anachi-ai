import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';

import { APP_COLORS } from '@/constants/appTheme';
import { useResponsive } from '@/utils/responsive';

export interface ProductGallerySlide {
  id: string;
  label: string;
  emoji: string;
  subtitle?: string;
  bg: string;
}

interface ProductGalleryScreenViewProps {
  visible: boolean;
  slides: ProductGallerySlide[];
  initialIndex?: number;
  productTitle: string;
  onClose: () => void;
}

export function ProductGalleryScreenView({
  visible,
  slides,
  initialIndex = 0,
  productTitle,
  onClose,
}: ProductGalleryScreenViewProps) {
  const { rs, rf } = useResponsive();
  const { width: screenWidth } = useWindowDimensions();
  const galleryScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [activeIndex, setActiveIndex] = useState(initialIndex);

  useEffect(() => {
    if (!visible) return;
    setActiveIndex(initialIndex);
    const timer = setTimeout(() => {
      galleryScrollRef.current?.scrollTo({
        x: initialIndex * screenWidth,
        animated: false,
      });
    }, 30);
    return () => clearTimeout(timer);
  }, [visible, initialIndex, screenWidth]);

  const handleMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (screenWidth <= 0) return;
    const nextIdx = Math.round(e.nativeEvent.contentOffset.x / screenWidth);
    if (nextIdx >= 0 && nextIdx < slides.length) {
      setActiveIndex(nextIdx);
    }
  };

  const handleSelectThumbnail = (index: number) => {
    setActiveIndex(index);
    galleryScrollRef.current?.scrollTo({
      x: index * screenWidth,
      animated: true,
    });
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={false}
      onRequestClose={onClose}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
        {/* Top Right Close Button */}
        <View style={[styles.topBar, { paddingHorizontal: rs(16), paddingTop: rs(10) }]}>
          <Text
            style={[styles.headerTitle, { fontSize: rf(13) }]}
            numberOfLines={1}>
            {productTitle}
          </Text>
          <Pressable
            style={({ pressed }) => [
              styles.closeBtn,
              { width: rs(36), height: rs(36), borderRadius: rs(18) },
              pressed && { opacity: 0.75 },
            ]}
            onPress={onClose}
            accessibilityLabel="Close gallery">
            <X size={rs(18)} color="#475569" />
          </Pressable>
        </View>

        {/* Full-screen Swipeable Gallery Carousel */}
        <ScrollView
          ref={galleryScrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={handleMomentumEnd}
          style={styles.carousel}>
          {slides.map((slide) => (
            <View
              key={slide.id}
              style={[styles.slidePage, { width: screenWidth, paddingHorizontal: rs(24) }]}>
              <View
                style={[
                  styles.slideStage,
                  {
                    backgroundColor: slide.bg,
                    borderRadius: rs(24),
                    width: screenWidth - rs(48),
                    height: screenWidth - rs(48),
                  },
                ]}>
                <Text style={{ fontSize: rf(140) }}>{slide.emoji}</Text>
                <View
                  style={[
                    styles.slideBadge,
                    { paddingHorizontal: rs(12), paddingVertical: rs(5), borderRadius: rs(999) },
                  ]}>
                  <Text style={[styles.slideBadgeText, { fontSize: rf(11.5) }]}>
                    {slide.label}
                  </Text>
                </View>
                {Boolean(slide.subtitle) && (
                  <Text style={[styles.slideSub, { fontSize: rf(12), marginTop: rs(8) }]}>
                    {slide.subtitle}
                  </Text>
                )}
              </View>
            </View>
          ))}
        </ScrollView>

        {/* Bottom Thumbnail Strip */}
        <View style={[styles.thumbTrayWrapper, { paddingHorizontal: rs(14), paddingBottom: rs(14) }]}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[
              styles.thumbTray,
              { borderRadius: rs(16), padding: rs(10), gap: rs(10) },
            ]}>
            {slides.map((slide, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <Pressable
                  key={slide.id}
                  onPress={() => handleSelectThumbnail(idx)}
                  style={[
                    styles.thumbCard,
                    {
                      width: rs(64),
                      height: rs(64),
                      borderRadius: rs(12),
                      backgroundColor: slide.bg,
                    },
                    isSelected && styles.thumbCardActive,
                  ]}>
                  <Text style={{ fontSize: rf(28) }}>{slide.emoji}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerTitle: {
    flex: 1,
    color: APP_COLORS.deepMaroon,
    fontWeight: '700',
  },
  closeBtn: {
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  carousel: {
    flex: 1,
  },
  slidePage: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  slideStage: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  slideBadge: {
    marginTop: 16,
    backgroundColor: 'rgba(107, 18, 24, 0.08)',
  },
  slideBadgeText: {
    color: APP_COLORS.deepMaroon,
    fontWeight: '800',
  },
  slideSub: {
    color: APP_COLORS.textMuted,
    fontWeight: '600',
    textAlign: 'center',
  },
  thumbTrayWrapper: {
    backgroundColor: '#FFFFFF',
  },
  thumbTray: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
  },
  thumbCard: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  thumbCardActive: {
    borderWidth: 2,
    borderColor: '#16A34A',
  },
});
