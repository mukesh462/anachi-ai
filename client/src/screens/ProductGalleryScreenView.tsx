import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';

import { ImageWithSkeleton } from '@/components/ui/ImageWithSkeleton';
import { APP_COLORS } from '@/constants/appTheme';
import { useResponsive } from '@/utils/responsive';

export interface ProductGallerySlide {
  id: string;
  emoji: string;
  imageUrl?: string;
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
    }, 20);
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
          <Pressable
            style={({ pressed }) => [
              styles.closeBtn,
              { width: rs(36), height: rs(36), borderRadius: rs(18) },
              pressed && { opacity: 0.75 },
            ]}
            onPress={onClose}
            hitSlop={12}
            accessibilityLabel="Close gallery">
            <X size={rs(18)} color="#FFFFFF" />
          </Pressable>
        </View>

        {/* Full-screen Edge-to-Edge Swipeable Gallery Carousel */}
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
              style={[styles.slidePage, { width: screenWidth }]}>
              <ImageWithSkeleton
                uri={slide.imageUrl}
                fallbackEmoji={slide.emoji}
                emojiSize={rf(130)}
                contentFit="contain"
                style={{
                  width: screenWidth,
                  height: screenWidth,
                  backgroundColor: '#FFFFFF',
                }}
              />
            </View>
          ))}
        </ScrollView>

        {/* Bottom Thumbnail Strip */}
        <View style={[styles.thumbTrayWrapper, { paddingHorizontal: rs(14), paddingBottom: rs(16) }]}>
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
                      width: rs(62),
                      height: rs(62),
                      borderRadius: rs(12),
                    },
                    isSelected && styles.thumbCardActive,
                  ]}>
                  <ImageWithSkeleton
                    uri={slide.imageUrl}
                    fallbackEmoji={slide.emoji}
                    emojiSize={rf(26)}
                    style={{ width: '100%', height: '100%', borderRadius: rs(10) }}
                  />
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
    backgroundColor: APP_COLORS.ivory,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  closeBtn: {
    backgroundColor: APP_COLORS.deepMaroon,
    alignItems: 'center',
    justifyContent: 'center',
  },
  carousel: {
    flex: 1,
  },
  slidePage: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_COLORS.ivory,
  },
  thumbTrayWrapper: {
    backgroundColor: APP_COLORS.ivory,
  },
  thumbTray: {
    backgroundColor: APP_COLORS.white,
    borderWidth: 1,
    borderColor: 'rgba(107, 18, 24, 0.16)',
    alignItems: 'center',
  },
  thumbCard: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  thumbCardActive: {
    borderWidth: 2,
    borderColor: '#16A34A',
  },
});
