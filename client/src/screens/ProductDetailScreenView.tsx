import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BackHandler,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  PackageCheck,
  Search,
  Share2,
  Star,
  Truck,
} from 'lucide-react-native';

import { ImageWithSkeleton } from '@/components/ui/ImageWithSkeleton';
import { APP_COLORS, APP_FONT_STYLES } from '@/constants/appTheme';
import {
  AppLang,
  UiProduct,
} from '@/data/nambaKadaiUiData';
import { CategoryListScreenView } from '@/screens/CategoryListScreenView';
import {
  ProductGalleryScreenView,
  ProductGallerySlide,
} from '@/screens/ProductGalleryScreenView';
import { catalogApi, mapApiProductToUiProduct } from '@/services/apiClient';
import { useResponsive } from '@/utils/responsive';

interface ProductDetailScreenViewProps {
  product: UiProduct;
  lang?: AppLang;
  cart: Record<string, number>;
  onUpdateQty: (productId: string, delta: number) => void;
  onSelectProduct: (product: UiProduct) => void;
  onOpenSearch?: () => void;
  onBack: () => void;
}

const GENERIC_BRANDS = new Set([
  'nambakadai choice',
  'anachi kadai',
  'local',
  'fresh farm',
  'unknown',
  '',
]);

function resolveDisplayBrand(product: UiProduct): string {
  const rawBrand = (product.brand || '').trim();
  if (rawBrand && !GENERIC_BRANDS.has(rawBrand.toLowerCase())) {
    return rawBrand;
  }
  const firstWord = product.en.trim().split(/\s+/)[0] || '';
  if (firstWord.length >= 3) {
    return firstWord.replace(/[^a-zA-Z0-9]/g, '') || 'Anachi Kadai';
  }
  return rawBrand || 'Anachi Kadai';
}

export function ProductDetailScreenView({
  product,
  lang = 'en',
  cart,
  onUpdateQty,
  onSelectProduct,
  onOpenSearch,
  onBack,
}: ProductDetailScreenViewProps) {
  const { rs, rf, wp } = useResponsive();
  const { width: screenWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const heroHeight = rs(300) + insets.top;
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const heroScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [showCompactHeader, setShowCompactHeader] = useState(false);
  const [highlightsExpanded, setHighlightsExpanded] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [galleryVisible, setGalleryVisible] = useState(false);
  const [brandListOpen, setBrandListOpen] = useState(false);

  useEffect(() => {
    if (brandListOpen || galleryVisible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [onBack, brandListOpen, galleryVisible]);

  // Reset scroll & expanded state when switching to a similar product
  useEffect(() => {
    setHighlightsExpanded(false);
    setShowCompactHeader(false);
    setActiveSlide(0);
    setGalleryVisible(false);
    setBrandListOpen(false);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    heroScrollRef.current?.scrollTo({ x: 0, animated: false });
  }, [product.id]);

  const qty = cart[product.id] || 0;
  const name = lang === 'ta' ? product.ta : product.en;
  const altName = lang === 'ta' ? product.en : product.ta;
  const weight = lang === 'ta' ? product.weightTa : product.weightEn;
  const brandName = resolveDisplayBrand(product);

  const gallerySlides: ProductGallerySlide[] = useMemo(() => {
    const rawImgs =
      product.images && product.images.length > 0
        ? product.images
        : product.imageUrl
          ? [product.imageUrl]
          : [];

    const isLowQualityOrSvg = (url: string) => {
      const lower = url.toLowerCase();
      const base = lower.split('?')[0].split('/').pop() || '';
      return (
        lower.includes('/thumbnails/') ||
        lower.includes('thumb_') ||
        lower.endsWith('.svg') ||
        /_1\.(?:jpg|jpeg|png|webp)$/.test(base)
      );
    };

    const hdImgs = rawImgs.filter((url) => Boolean(url) && !isLowQualityOrSvg(url));
    const finalImgs =
      hdImgs.length > 0
        ? hdImgs
        : product.imageUrl && !isLowQualityOrSvg(product.imageUrl)
          ? [product.imageUrl]
          : [];

    if (finalImgs.length > 0) {
      return finalImgs.map((url, idx) => ({
        id: `hd-${idx}`,
        emoji: product.emoji,
        imageUrl: url,
      }));
    }

    return [
      {
        id: 'fallback',
        emoji: product.emoji,
      },
    ];
  }, [product.emoji, product.imageUrl, product.images]);

  const savings = Math.max(0, product.mrp - product.price);
  const discountPct =
    product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;

  const [similarProducts, setSimilarProducts] = useState<UiProduct[]>([]);
  const [topCategoryProducts, setTopCategoryProducts] = useState<UiProduct[]>([]);

  useEffect(() => {
    let active = true;
    const loadRelated = async () => {
      try {
        const [catRes, allRes] = await Promise.all([
          catalogApi.listProducts({
            category: product.categorySlug,
            limit: 20,
          }),
          catalogApi.listProducts({ limit: 24 }),
        ]);
        if (!active) return;

        const catMapped = catRes.products
          .map(mapApiProductToUiProduct)
          .filter((p) => p.id !== product.id);
        const allMapped = allRes.products
          .map(mapApiProductToUiProduct)
          .filter((p) => p.id !== product.id);

        const similar = (catMapped.length > 0 ? catMapped : allMapped).slice(0, 6);
        const similarIds = new Set(similar.map((s) => s.id));
        const topRemainder = [
          ...catMapped.filter((p) => !similarIds.has(p.id)),
          ...allMapped.filter((p) => !similarIds.has(p.id)),
        ].slice(0, 6);

        setSimilarProducts(similar);
        setTopCategoryProducts(topRemainder);
      } catch {
        if (!active) return;
        setSimilarProducts([]);
        setTopCategoryProducts([]);
      }
    };
    void loadRelated();
    return () => {
      active = false;
    };
  }, [product.id, product.categorySlug]);

  const handleScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    setShowCompactHeader(y > 220);
  }, []);

  const handleShare = async () => {
    try {
      await Share.share({
        message: `${name} (${weight}) - ₹${product.price} on Anachi Kadai!`,
      });
    } catch {
      // Ignore share cancellation
    }
  };

  if (brandListOpen) {
    return (
      <CategoryListScreenView
        title={
          lang === 'ta'
            ? `${brandName} பொருட்கள்`
            : `${brandName} Products`
        }
        brandFilter={brandName}
        lang={lang}
        cart={cart}
        onUpdateQty={onUpdateQty}
        onOpenSearch={onOpenSearch}
        onBack={() => setBrandListOpen(false)}
      />
    );
  }

  const renderMiniGridCard = (item: UiProduct) => {
    const itemQty = cart[item.id] || 0;
    const itemName = lang === 'ta' ? item.ta : item.en;
    const itemWeight = lang === 'ta' ? item.weightTa : item.weightEn;
    const itemDiscount =
      item.mrp > item.price
        ? Math.round(((item.mrp - item.price) / item.mrp) * 100)
        : 0;

    return (
      <Pressable
        key={item.id}
        style={[styles.miniCard, { width: '31.5%', borderRadius: rs(12), padding: rs(6) }]}
        onPress={() => onSelectProduct(item)}>
        <View style={[styles.miniImageBox, { height: rs(72), borderRadius: rs(10), overflow: 'hidden' }]}>
          <ImageWithSkeleton
            uri={item.imageUrl}
            fallbackEmoji={item.emoji}
            emojiSize={rf(30)}
            style={{ width: '100%', height: '100%' }}
          />
          {itemQty === 0 ? (
            <Pressable
              style={[
                styles.miniAddBtn,
                { paddingHorizontal: rs(10), paddingVertical: rs(4), borderRadius: rs(7) },
              ]}
              onPress={(e) => {
                e.stopPropagation();
                onUpdateQty(item.id, 1);
              }}>
              <Text style={[styles.miniAddText, { fontSize: rf(10) }]}>ADD</Text>
            </Pressable>
          ) : (
            <View
              style={[
                styles.miniStepper,
                { paddingHorizontal: rs(6), paddingVertical: rs(3), borderRadius: rs(7) },
              ]}>
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  onUpdateQty(item.id, -1);
                }}>
                <Text style={[styles.miniStepperText, { fontSize: rf(11) }]}>-</Text>
              </Pressable>
              <Text style={[styles.miniStepperText, { fontSize: rf(10) }]}>{itemQty}</Text>
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  onUpdateQty(item.id, 1);
                }}>
                <Text style={[styles.miniStepperText, { fontSize: rf(11) }]}>+</Text>
              </Pressable>
            </View>
          )}
        </View>

        <View style={[styles.miniWeightPill, { marginTop: rs(6) }]}>
          <Text style={[styles.miniWeightText, { fontSize: rf(9) }]}>{itemWeight}</Text>
        </View>

        <Text style={[styles.miniTitle, { fontSize: rf(10.5), marginTop: rs(4) }]} numberOfLines={2}>
          {itemName}
        </Text>

        <View style={[styles.miniRatingRow, { marginTop: rs(3) }]}>
          <Star size={rs(9)} color="#F59E0B" fill="#F59E0B" />
          <Text style={[styles.miniRatingText, { fontSize: rf(9) }]}>4.8</Text>
          <Clock size={rs(9)} color="#166534" style={{ marginLeft: 4 }} />
          <Text style={[styles.miniEtaText, { fontSize: rf(8.5) }]}>
            {lang === 'ta' ? 'விரைவு' : 'FAST'}
          </Text>
        </View>

        {itemDiscount > 0 && (
          <Text style={[styles.miniDiscountText, { fontSize: rf(9), marginTop: rs(2) }]}>
            {itemDiscount}% OFF
          </Text>
        )}

        <View style={[styles.miniPriceRow, { marginTop: rs(2) }]}>
          <Text style={[styles.miniPrice, { fontSize: rf(11.5) }]}>₹{item.price}</Text>
          {item.mrp > item.price && (
            <Text style={[styles.miniMrp, { fontSize: rf(9.5) }]}>₹{item.mrp}</Text>
          )}
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom', 'left', 'right']}>
      <StatusBar style={showCompactHeader ? 'light' : 'dark'} />
      <View style={styles.container}>
        {/* Compact Sticky Header (covers full top status/network area in maroon theme) */}
        {showCompactHeader && (
          <View
            style={[
              styles.topHeader,
              styles.topHeaderCompact,
              {
                paddingTop: insets.top + rs(8),
                paddingBottom: rs(10),
                paddingHorizontal: wp(4),
              },
            ]}>
            <Pressable
              style={[styles.compactCircleBtn, { width: rs(38), height: rs(38), borderRadius: rs(19) }]}
              onPress={onBack}
              hitSlop={12}>
              <ChevronLeft size={rs(20)} color={APP_COLORS.white} />
            </Pressable>

            <View style={styles.compactTitleWrap}>
              <View style={[styles.compactThumb, { width: rs(32), height: rs(32), borderRadius: rs(8), overflow: 'hidden' }]}>
                <ImageWithSkeleton
                  uri={gallerySlides[0]?.imageUrl}
                  fallbackEmoji={product.emoji}
                  emojiSize={rf(18)}
                  style={{ width: '100%', height: '100%' }}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.compactName, { fontSize: rf(12.5) }]} numberOfLines={1}>
                  {name}
                </Text>
                <View style={styles.compactPriceRow}>
                  <Text style={[styles.compactPrice, { fontSize: rf(12) }]}>₹{product.price}</Text>
                  {product.mrp > product.price && (
                    <Text style={[styles.compactMrp, { fontSize: rf(10.5) }]}>₹{product.mrp}</Text>
                  )}
                </View>
              </View>
            </View>

            <View style={[styles.headerRightActions, { gap: rs(8) }]}>
              {onOpenSearch && (
                <Pressable
                  style={[styles.compactCircleBtn, { width: rs(38), height: rs(38), borderRadius: rs(19) }]}
                  onPress={onOpenSearch}
                  hitSlop={8}>
                  <Search size={rs(18)} color={APP_COLORS.white} />
                </Pressable>
              )}
              <Pressable
                style={[styles.compactCircleBtn, { width: rs(38), height: rs(38), borderRadius: rs(19) }]}
                onPress={handleShare}
                hitSlop={8}>
                <Share2 size={rs(18)} color={APP_COLORS.white} />
              </Pressable>
            </View>
          </View>
        )}

        <ScrollView
          ref={scrollRef}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: rs(24), gap: rs(12) }}>
          {/* Full-Width Edge-to-Edge Hero Carousel (covers full top network/status bar area) */}
          <View style={[styles.heroBox, { height: heroHeight }]}>
            <ScrollView
              ref={heroScrollRef}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => {
                if (screenWidth <= 0) return;
                const idx = Math.round(e.nativeEvent.contentOffset.x / screenWidth);
                if (idx >= 0 && idx < gallerySlides.length) {
                  setActiveSlide(idx);
                }
              }}>
              {gallerySlides.map((slide, idx) => (
                <Pressable
                  key={slide.id}
                  style={{ width: screenWidth, height: heroHeight }}
                  onPress={() => {
                    setActiveSlide(idx);
                    setGalleryVisible(true);
                  }}>
                  <ImageWithSkeleton
                    uri={slide.imageUrl}
                    fallbackEmoji={slide.emoji}
                    emojiSize={rf(110)}
                    contentFit="cover"
                    style={{ width: screenWidth, height: heroHeight, backgroundColor: '#FFFFFF' }}
                  />
                </Pressable>
              ))}
            </ScrollView>

            {/* Floating Top Bar Overlaid on Hero */}
            <View
              pointerEvents="box-none"
              style={[styles.floatingTopBar, { paddingHorizontal: wp(4), top: insets.top + rs(8) }]}>
              <Pressable
                style={[styles.circleBtn, { width: rs(38), height: rs(38), borderRadius: rs(19) }]}
                onPress={onBack}
                hitSlop={12}>
                <ChevronLeft size={rs(20)} color={APP_COLORS.deepMaroon} />
              </Pressable>

              <View style={[styles.headerRightActions, { gap: rs(8) }]}>
                {onOpenSearch && (
                  <Pressable
                    style={[styles.circleBtn, { width: rs(38), height: rs(38), borderRadius: rs(19) }]}
                    onPress={onOpenSearch}
                    hitSlop={8}>
                    <Search size={rs(18)} color={APP_COLORS.deepMaroon} />
                  </Pressable>
                )}
                <Pressable
                  style={[styles.circleBtn, { width: rs(38), height: rs(38), borderRadius: rs(19) }]}
                  onPress={handleShare}
                  hitSlop={8}>
                  <Share2 size={rs(18)} color={APP_COLORS.deepMaroon} />
                </Pressable>
              </View>
            </View>

            {/* Pagination Dots Overlaid at Bottom of Hero */}
            {gallerySlides.length > 1 && (
              <View pointerEvents="none" style={styles.dotsRow}>
                {gallerySlides.map((slide, idx) => (
                  <View
                    key={slide.id}
                    style={[styles.dot, idx === activeSlide && styles.dotActive]}
                  />
                ))}
              </View>
            )}
          </View>

          {/* Core Product Info Card */}
          <View style={[styles.sectionCard, { marginHorizontal: wp(3.5), borderRadius: rs(16), padding: rs(14), gap: rs(8) }]}>
            <View style={styles.ratingEtaRow}>
              <View style={styles.ratingPill}>
                <Star size={rs(11)} color="#16A34A" fill="#16A34A" />
                <Text style={[styles.ratingText, { fontSize: rf(11.5) }]}>
                  4.8 (1.2k)
                </Text>
              </View>
              <Text style={styles.dotDivider}>|</Text>
              <Clock size={rs(12)} color={APP_COLORS.deepMaroon} />
              <Text style={[styles.etaLabel, { fontSize: rf(11.5) }]}>
                {lang === 'ta' ? 'விரைவு டெலிவரி' : 'Fast Delivery'}
              </Text>
            </View>

            <Text style={[styles.productTitle, { fontSize: rf(18) }]}>{name}</Text>
            <Text style={[styles.productSub, { fontSize: rf(12.5) }]}>
              {altName !== name ? `${altName} • ` : ''}Net quantity - {weight}
            </Text>

            <View style={[styles.priceRow, { marginTop: rs(4) }]}>
              <View style={[styles.greenPriceBadge, { paddingHorizontal: rs(10), paddingVertical: rs(4), borderRadius: rs(8) }]}>
                <Text style={[styles.greenPriceText, { fontSize: rf(18) }]}>
                  ₹{product.price}
                </Text>
              </View>
              {savings > 0 && (
                <Text style={[styles.savingsInline, { fontSize: rf(12) }]}>
                  ₹{savings} OFF
                </Text>
              )}
            </View>

            {product.mrp > product.price && (
              <Text style={[styles.mrpLine, { fontSize: rf(12) }]}>
                MRP <Text style={styles.mrpStrike}>₹{product.mrp}</Text> (incl. of all taxes)
              </Text>
            )}

            <Pressable
              style={[styles.brandRowBtn, { borderRadius: rs(12), padding: rs(10), marginTop: rs(4) }]}
              onPress={() => setBrandListOpen(true)}>
              <View style={{ width: rs(24), height: rs(24), borderRadius: rs(6), overflow: 'hidden' }}>
                <ImageWithSkeleton
                  uri={gallerySlides[0]?.imageUrl}
                  fallbackEmoji={product.emoji}
                  emojiSize={rf(15)}
                  style={{ width: '100%', height: '100%' }}
                />
              </View>
              <Text style={[styles.brandRowText, { fontSize: rf(12.5) }]}>
                {lang === 'ta'
                  ? `அனைத்து ${brandName} பொருட்களையும் காண்க`
                  : `View all ${brandName} products`}
              </Text>
              <ChevronRight size={rs(16)} color={APP_COLORS.deepMaroon} />
            </Pressable>
          </View>

          {/* Trust & Delivery Cards */}
          <View style={[styles.sectionCard, { marginHorizontal: wp(3.5), borderRadius: rs(16), padding: rs(12) }]}>
            <View style={[styles.trustRow, { gap: rs(10) }]}>
              <View style={[styles.trustBox, { borderRadius: rs(12), padding: rs(10) }]}>
                <PackageCheck size={rs(22)} color={APP_COLORS.deepMaroon} />
                <Text style={[styles.trustLabel, { fontSize: rf(11) }]}>
                  {lang === 'ta' ? 'தரமான பேக்கிங்' : 'Fresh Quality'}
                </Text>
              </View>
              <View style={[styles.trustBox, { borderRadius: rs(12), padding: rs(10) }]}>
                <Truck size={rs(22)} color={APP_COLORS.deepMaroon} />
                <Text style={[styles.trustLabel, { fontSize: rf(11) }]}>
                  {lang === 'ta' ? 'விரைவு டெலிவரி' : 'Fast Delivery'}
                </Text>
              </View>
            </View>
          </View>

          {/* Highlights & Information Card */}
          <View style={[styles.sectionCard, { marginHorizontal: wp(3.5), borderRadius: rs(16), padding: rs(14), gap: rs(10) }]}>
            <Text style={[styles.sectionHeading, { fontSize: rf(15) }]}>
              {lang === 'ta' ? 'முக்கிய விவரங்கள்' : 'Highlights'}
            </Text>

            <View style={styles.infoRow}>
              <Text style={[styles.infoKey, { fontSize: rf(12) }]}>Brand</Text>
              <Text style={[styles.infoVal, { fontSize: rf(12) }]}>{brandName}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={[styles.infoKey, { fontSize: rf(12) }]}>Key Features</Text>
              <Text style={[styles.infoVal, { fontSize: rf(12) }]}>
                Handpicked neighborhood store quality, hygienically packed for daily kitchen needs.
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={[styles.infoKey, { fontSize: rf(12) }]}>Dietary Preference</Text>
              <Text style={[styles.infoVal, { fontSize: rf(12) }]}>Veg</Text>
            </View>

            {highlightsExpanded && (
              <>
                <View style={styles.infoRow}>
                  <Text style={[styles.infoKey, { fontSize: rf(12) }]}>Weight / Unit</Text>
                  <Text style={[styles.infoVal, { fontSize: rf(12) }]}>{weight}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={[styles.infoKey, { fontSize: rf(12) }]}>Packaging Type</Text>
                  <Text style={[styles.infoVal, { fontSize: rf(12) }]}>Sealed Pouch / Pack</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={[styles.infoKey, { fontSize: rf(12) }]}>Storage Instruction</Text>
                  <Text style={[styles.infoVal, { fontSize: rf(12) }]}>
                    Store in a cool and dry place away from direct sunlight.
                  </Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={[styles.infoKey, { fontSize: rf(12) }]}>Disclaimer</Text>
                  <Text style={[styles.infoVal, { fontSize: rf(11.5) }]}>
                    All images are for representational purposes only. Please check the physical label before use.
                  </Text>
                </View>
              </>
            )}

            <Pressable
              style={styles.viewMoreBtn}
              onPress={() => setHighlightsExpanded((prev) => !prev)}>
              <Text style={[styles.viewMoreText, { fontSize: rf(12.5) }]}>
                {highlightsExpanded ? 'View Less' : 'View More'}
              </Text>
              {highlightsExpanded ? (
                <ChevronUp size={rs(15)} color={APP_COLORS.deepMaroon} />
              ) : (
                <ChevronDown size={rs(15)} color={APP_COLORS.deepMaroon} />
              )}
            </Pressable>
          </View>

          {/* Similar Products 3-Column Grid */}
          <View style={[styles.sectionCard, { marginHorizontal: wp(3.5), borderRadius: rs(16), padding: rs(14), gap: rs(10) }]}>
            <Text style={[styles.sectionHeading, { fontSize: rf(15) }]}>
              {lang === 'ta' ? 'இதே போன்ற பொருட்கள்' : 'Similar products'}
            </Text>
            <View style={styles.miniGrid}>
              {similarProducts.map(renderMiniGridCard)}
            </View>
          </View>

          {/* Top Products in this Category */}
          {topCategoryProducts.length > 0 && (
            <View style={[styles.sectionCard, { marginHorizontal: wp(3.5), borderRadius: rs(16), padding: rs(14), gap: rs(10) }]}>
              <Text style={[styles.sectionHeading, { fontSize: rf(15) }]}>
                {lang === 'ta' ? 'சிறந்த தேர்வுகள்' : 'Top products in this category'}
              </Text>
              <View style={styles.miniGrid}>
                {topCategoryProducts.map(renderMiniGridCard)}
              </View>
            </View>
          )}
        </ScrollView>

        {/* Sticky Bottom Add to Cart Bar */}
        <View style={[styles.bottomBar, { paddingHorizontal: wp(4), paddingVertical: rs(12) }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.bottomWeight, { fontSize: rf(11.5) }]}>{weight}</Text>
            <View style={styles.bottomPriceRow}>
              <Text style={[styles.bottomPrice, { fontSize: rf(17) }]}>₹{product.price}</Text>
              {product.mrp > product.price && (
                <Text style={[styles.bottomMrp, { fontSize: rf(12) }]}>MRP ₹{product.mrp}</Text>
              )}
              {discountPct > 0 && (
                <View style={styles.bottomOffBadge}>
                  <Text style={[styles.bottomOffText, { fontSize: rf(10) }]}>
                    {discountPct}% OFF
                  </Text>
                </View>
              )}
            </View>
            <Text style={[styles.taxNote, { fontSize: rf(9.5) }]}>
              Inclusive of all taxes
            </Text>
          </View>

          {qty === 0 ? (
            <Pressable
              style={({ pressed }) => [
                styles.bottomAddBtn,
                { paddingHorizontal: rs(28), paddingVertical: rs(13), borderRadius: rs(12) },
                pressed && { opacity: 0.88 },
              ]}
              onPress={() => onUpdateQty(product.id, 1)}>
              <Text style={[styles.bottomAddBtnText, { fontSize: rf(15) }]}>
                {lang === 'ta' ? 'கூடையில் சேர்' : 'Add to cart'}
              </Text>
            </Pressable>
          ) : (
            <View
              style={[
                styles.bottomStepper,
                { paddingHorizontal: rs(14), paddingVertical: rs(10), borderRadius: rs(12), gap: rs(16) },
              ]}>
              <Pressable onPress={() => onUpdateQty(product.id, -1)}>
                <Text style={[styles.bottomStepperSign, { fontSize: rf(18) }]}>−</Text>
              </Pressable>
              <Text style={[styles.bottomStepperQty, { fontSize: rf(15) }]}>{qty}</Text>
              <Pressable onPress={() => onUpdateQty(product.id, 1)}>
                <Text style={[styles.bottomStepperSign, { fontSize: rf(18) }]}>+</Text>
              </Pressable>
            </View>
          )}
        </View>

        <ProductGalleryScreenView
          visible={galleryVisible}
          slides={gallerySlides}
          initialIndex={activeSlide}
          productTitle={name}
          onClose={() => setGalleryVisible(false)}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: APP_COLORS.ivory,
  },
  container: {
    flex: 1,
    backgroundColor: '#F6F3EC',
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: APP_COLORS.deepMaroon,
  },
  topHeaderCompact: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 215, 0, 0.25)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 5,
    elevation: 5,
  },
  compactCircleBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingTopBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 5,
  },
  circleBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(107, 18, 24, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  compactTitleWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  compactThumb: {
    backgroundColor: '#FEF9E7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactName: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.white,
  },
  compactPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  compactPrice: {
    color: '#FACC15',
    fontWeight: '900',
  },
  compactMrp: {
    color: APP_COLORS.amberSoft,
    textDecorationLine: 'line-through',
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroBox: {
    backgroundColor: APP_COLORS.white,
    position: 'relative',
  },
  dotsRow: {
    position: 'absolute',
    bottom: 12,
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#CBD5E1',
  },
  dotActive: {
    width: 16,
    backgroundColor: APP_COLORS.deepMaroon,
  },
  sectionCard: {
    backgroundColor: APP_COLORS.white,
    borderWidth: 1,
    borderColor: 'rgba(107, 18, 24, 0.08)',
  },
  ratingEtaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    color: '#166534',
    fontWeight: '800',
  },
  dotDivider: {
    color: '#CBD5E1',
  },
  etaLabel: {
    color: APP_COLORS.deepMaroon,
    fontWeight: '700',
  },
  productTitle: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
  },
  productSub: {
    color: APP_COLORS.textMuted,
    fontWeight: '600',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  greenPriceBadge: {
    backgroundColor: APP_COLORS.deepMaroon,
  },
  greenPriceText: {
    color: APP_COLORS.gold,
    fontWeight: '900',
  },
  savingsInline: {
    color: '#166534',
    fontWeight: '800',
  },
  mrpLine: {
    color: APP_COLORS.textMuted,
    fontWeight: '600',
  },
  mrpStrike: {
    textDecorationLine: 'line-through',
  },
  brandRowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFDF7',
    borderWidth: 1,
    borderColor: 'rgba(107, 18, 24, 0.12)',
  },
  brandRowText: {
    flex: 1,
    color: APP_COLORS.deepMaroon,
    fontWeight: '700',
  },
  trustRow: {
    flexDirection: 'row',
  },
  trustBox: {
    flex: 1,
    backgroundColor: '#FEF9E7',
    alignItems: 'center',
    gap: 6,
  },
  trustLabel: {
    color: APP_COLORS.deepMaroon,
    fontWeight: '700',
    textAlign: 'center',
  },
  sectionHeading: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
  },
  infoRow: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 4,
  },
  infoKey: {
    width: '34%',
    color: APP_COLORS.textMuted,
    fontWeight: '600',
  },
  infoVal: {
    flex: 1,
    color: APP_COLORS.deepMaroon,
    fontWeight: '600',
    lineHeight: 18,
  },
  viewMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingTop: 6,
  },
  viewMoreText: {
    color: APP_COLORS.deepMaroon,
    fontWeight: '800',
  },
  miniGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  miniCard: {
    backgroundColor: '#FFFDF7',
    borderWidth: 1,
    borderColor: 'rgba(107, 18, 24, 0.08)',
  },
  miniImageBox: {
    backgroundColor: '#FEF9E7',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  miniAddBtn: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#16A34A',
  },
  miniAddText: {
    color: '#16A34A',
    fontWeight: '900',
  },
  miniStepper: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#16A34A',
  },
  miniStepperText: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  miniWeightPill: {
    alignSelf: 'flex-start',
    backgroundColor: APP_COLORS.amberLight,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  miniWeightText: {
    color: APP_COLORS.deepMaroon,
    fontWeight: '700',
  },
  miniTitle: {
    color: APP_COLORS.deepMaroon,
    fontWeight: '800',
    minHeight: 28,
  },
  miniRatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  miniRatingText: {
    color: APP_COLORS.textMuted,
    fontWeight: '700',
  },
  miniEtaText: {
    color: '#166534',
    fontWeight: '800',
  },
  miniDiscountText: {
    color: '#166534',
    fontWeight: '800',
  },
  miniPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  miniPrice: {
    color: APP_COLORS.deepMaroon,
    fontWeight: '900',
  },
  miniMrp: {
    color: APP_COLORS.textLightMuted,
    textDecorationLine: 'line-through',
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: APP_COLORS.white,
    borderTopWidth: 1,
    borderTopColor: 'rgba(107, 18, 24, 0.12)',
    gap: 12,
  },
  bottomWeight: {
    color: APP_COLORS.textMuted,
    fontWeight: '700',
  },
  bottomPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  bottomPrice: {
    color: APP_COLORS.deepMaroon,
    fontWeight: '900',
  },
  bottomMrp: {
    color: APP_COLORS.textLightMuted,
    textDecorationLine: 'line-through',
    fontWeight: '600',
  },
  bottomOffBadge: {
    backgroundColor: APP_COLORS.amberLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  bottomOffText: {
    color: APP_COLORS.deepMaroon,
    fontWeight: '800',
  },
  taxNote: {
    color: APP_COLORS.textLightMuted,
  },
  bottomAddBtn: {
    backgroundColor: APP_COLORS.deepMaroon,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomAddBtnText: {
    color: '#FFFDF7',
    fontWeight: '900',
  },
  bottomStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: APP_COLORS.deepMaroon,
  },
  bottomStepperSign: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  bottomStepperQty: {
    color: '#FFFFFF',
    fontWeight: '900',
    minWidth: 18,
    textAlign: 'center',
  },
});
