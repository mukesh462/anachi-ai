import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, X } from 'lucide-react-native';

import { AllCategoriesGrid } from '@/components/home/AllCategoriesGrid';
import { FloatingBottomDock } from '@/components/home/FloatingBottomDock';
import { HomeHeader } from '@/components/home/HomeHeader';
import { ProductSectionRow } from '@/components/home/ProductSectionRow';
import { PromoBannerCard } from '@/components/home/PromoBannerCard';
import {
  APP_COLORS,
  APP_FONT_STYLES,
} from '@/constants/appTheme';
import {
  AppLang,
  UiCategory,
  UiProduct,
  UI_PRODUCTS,
  UI_TRANSLATIONS,
} from '@/data/nambaKadaiUiData';
import { CategoryProductsScreenView } from '@/screens/CategoryProductsScreenView';
import { ProductDetailScreenView } from '@/screens/ProductDetailScreenView';
import { ProfileScreenView } from '@/screens/ProfileScreenView';
import { useResponsive } from '@/utils/responsive';

interface HomeScreenViewProps {
  initialSection?: UiCategory['target'];
  lang: AppLang;
  userName?: string;
  phone?: string;
  showLoginSuccessToast?: boolean;
  showBottomDock?: boolean;
  cart?: Record<string, number>;
  onUpdateQty?: (productId: string, delta: number) => void;
  onOpenSearch?: () => void;
  onOpenAnachiAi?: () => void;
  onLogout?: () => void;
}

export function HomeScreenView({
  initialSection,
  lang,
  userName,
  phone,
  showLoginSuccessToast = false,
  showBottomDock = false,
  cart: externalCart,
  onUpdateQty: externalUpdateQty,
  onOpenSearch,
  onOpenAnachiAi,
  onLogout,
}: HomeScreenViewProps) {
  const { rs, rf, wp } = useResponsive();
  const [internalCart, setInternalCart] = useState<Record<string, number>>({});
  const cart = externalCart ?? internalCart;
  const [activeTab, setActiveTab] = useState<'home' | 'categories'>('home');
  const [selectedProduct, setSelectedProduct] = useState<UiProduct | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<UiCategory['target'] | null>(null);
  const [profileVisible, setProfileVisible] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [toastAnim] = useState(() => new Animated.Value(0));

  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const sectionY = useRef<Record<string, number>>({});
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const successToastShown = useRef(false);
  const initialScrollHandled = useRef(false);

  const t = UI_TRANSLATIONS[lang];
  const displayName = userName?.trim() || (lang === 'ta' ? 'கார்த்திக்' : 'Karthik');

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    toastAnim.setValue(0);
    Animated.spring(toastAnim, {
      toValue: 1,
      speed: 20,
      bounciness: 5,
      useNativeDriver: true,
    }).start();
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMsg(null);
    }, 3000);
  }, [toastAnim]);

  const dismissToast = () => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastMsg(null);
  };

  useEffect(
    () => () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    },
    []
  );

  useEffect(() => {
    if (!showLoginSuccessToast || successToastShown.current) return;
    successToastShown.current = true;
    showToast(
      lang === 'ta'
        ? 'வெற்றிகரமாக உள்நுழைந்துவிட்டீர்கள்! அண்ணாச்சி கடை 🏪'
        : 'Login successful! Welcome to Anachi Kadai 🏪'
    );
  }, [lang, showLoginSuccessToast, showToast]);

  const totalCartCount = useMemo(
    () => Object.values(cart).reduce((sum, q) => sum + q, 0),
    [cart]
  );

  const handleUpdateQty = (productId: string, delta: number) => {
    if (externalUpdateQty) {
      externalUpdateQty(productId, delta);
    } else {
      setInternalCart((prev) => {
        const next = Math.max(0, (prev[productId] || 0) + delta);
        if (next === 0) {
          const copy = { ...prev };
          delete copy[productId];
          return copy;
        }
        return { ...prev, [productId]: next };
      });
    }
    if (delta > 0) {
      showToast(
        lang === 'ta'
          ? 'கூடையில் சேர்க்கப்பட்டது! 🛒'
          : 'Added to Anachi Kadai basket! 🛒'
      );
    }
  };

  const scrollToSection = useCallback((key: string) => {
    const y = sectionY.current[key] ?? 0;
    scrollRef.current?.scrollTo({ y: Math.max(0, y - 10), animated: true });
  }, []);

  const recordSectionLayout = useCallback(
    (key: UiCategory['target'], y: number) => {
      sectionY.current[key] = y;
      if (initialSection === key && !initialScrollHandled.current) {
        initialScrollHandled.current = true;
        requestAnimationFrame(() => scrollToSection(key));
      }
    },
    [initialSection, scrollToSection]
  );

  useEffect(() => {
    initialScrollHandled.current = false;
    if (!initialSection || sectionY.current[initialSection] === undefined) return;
    initialScrollHandled.current = true;
    const frame = requestAnimationFrame(() => scrollToSection(initialSection));
    return () => cancelAnimationFrame(frame);
  }, [initialSection, scrollToSection]);

  if (selectedProduct) {
    return (
      <ProductDetailScreenView
        product={selectedProduct}
        lang={lang}
        cart={cart}
        onUpdateQty={handleUpdateQty}
        onSelectProduct={setSelectedProduct}
        onOpenSearch={() => {
          setSelectedProduct(null);
          onOpenSearch?.();
        }}
        onBack={() => setSelectedProduct(null)}
      />
    );
  }

  if (selectedCategory) {
    return (
      <CategoryProductsScreenView
        initialCategory={selectedCategory}
        lang={lang}
        cart={cart}
        onUpdateQty={handleUpdateQty}
        onOpenSearch={() => {
          setSelectedCategory(null);
          onOpenSearch?.();
        }}
        onBack={() => setSelectedCategory(null)}
      />
    );
  }

  if (profileVisible) {
    return (
      <ProfileScreenView
        lang={lang}
        userName={displayName}
        phone={phone}
        onBack={() => setProfileVisible(false)}
        onLogout={() => {
          setProfileVisible(false);
          onLogout?.();
        }}
      />
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.container}>
        {/* 1. Compact Header */}
        <HomeHeader
          lang={lang}
          userName={displayName}
          cartCount={totalCartCount}
          onPressSearch={onOpenSearch}
          onPressCart={() =>
            showToast(
              lang === 'ta'
                ? `உங்கள் கூடையில் ${totalCartCount} பொருட்கள் உள்ளன`
                : `You have ${totalCartCount} items in your basket`
            )
          }
        />

        {/* Scrollable Sections */}
        <ScrollView
          ref={scrollRef}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: wp(4),
            paddingTop: rs(14),
            paddingBottom: rs(118),
            gap: rs(18),
          }}>
          {/* 2. Promo Banner */}
          <PromoBannerCard lang={lang} />

          {/* 3. Best Sellers */}
          <View
            onLayout={(e) => {
              recordSectionLayout('bestseller', e.nativeEvent.layout.y);
            }}>
            <ProductSectionRow
              title={`🔥 ${t.bestSellerTitle}`}
              subtitle={t.bestSellerSub}
              badgeText={t.seeAll}
              items={UI_PRODUCTS.bestseller}
              lang={lang}
              cart={cart}
              onUpdateQty={handleUpdateQty}
              onPressProduct={setSelectedProduct}
            />
          </View>

          {/* 4. All Categories Grid */}
          <View>
            <AllCategoriesGrid
              lang={lang}
              onSelectCategory={(target) => setSelectedCategory(target)}
            />
          </View>

          {/* 5. Dairy Products */}
          <View
            onLayout={(e) => {
              recordSectionLayout('dairy', e.nativeEvent.layout.y);
            }}>
            <ProductSectionRow
              title={`🥛 ${t.dairyTitle}`}
              badgeText={t.freshDailyBadge}
              items={UI_PRODUCTS.dairy}
              lang={lang}
              cart={cart}
              onUpdateQty={handleUpdateQty}
              onPressProduct={setSelectedProduct}
            />
          </View>

          {/* 6. Masala & Spices */}
          <View
            onLayout={(e) => {
              recordSectionLayout('masala', e.nativeEvent.layout.y);
            }}>
            <ProductSectionRow
              title={`🌶️ ${t.masalaTitle}`}
              badgeText={t.pureSpicesBadge}
              items={UI_PRODUCTS.masala}
              lang={lang}
              cart={cart}
              onUpdateQty={handleUpdateQty}
              onPressProduct={setSelectedProduct}
            />
          </View>

          {/* 7. Vegetables & Fruits */}
          <View
            onLayout={(e) => {
              recordSectionLayout('vegfruits', e.nativeEvent.layout.y);
            }}>
            <ProductSectionRow
              title={`🥬 ${t.vegFruitsTitle}`}
              badgeText={t.farmFreshBadge}
              items={UI_PRODUCTS.vegfruits}
              lang={lang}
              cart={cart}
              onUpdateQty={handleUpdateQty}
              onPressProduct={setSelectedProduct}
            />
          </View>

          {/* 8. Rice & Briyani Specials */}
          <View
            onLayout={(e) => {
              recordSectionLayout('rice', e.nativeEvent.layout.y);
            }}>
            <ProductSectionRow
              title={`🌾 ${t.riceTitle}`}
              badgeText={t.topQualityBadge}
              items={UI_PRODUCTS.rice}
              lang={lang}
              cart={cart}
              onUpdateQty={handleUpdateQty}
              onPressProduct={setSelectedProduct}
            />
          </View>
        </ScrollView>

        {/* Floating Bottom Dock (when rendered standalone outside Tabs layout) */}
        {showBottomDock && (
          <FloatingBottomDock
            lang={lang}
            activeTab={activeTab}
            onPressHome={() => {
              setActiveTab('home');
              scrollRef.current?.scrollTo({ y: 0, animated: true });
            }}
            onPressCategories={() => setSelectedCategory('bestseller')}
            onPressAnachiAi={() =>
              onOpenAnachiAi
                ? onOpenAnachiAi()
                : showToast(
                    lang === 'ta'
                      ? 'அண்ணாச்சி AI தயார்! 🎙️'
                      : 'Anachi AI Voice Assistant ready! 🎙️'
                  )
            }
            onPressOrders={() =>
              showToast(
                lang === 'ta'
                  ? 'சமீபத்திய ஆர்டர் #NK1042 • வழங்கப்பட்டது'
                  : 'Recent Order #NK1042 • Delivered'
              )
            }
            onPressProfile={() => setProfileVisible(true)}
          />
        )}

        {/* Toast Notification */}
        {toastMsg && (
          <Animated.View
            style={[
              styles.toastBanner,
              {
                bottom: rs(104),
                left: wp(4),
                right: wp(4),
                opacity: toastAnim,
                transform: [
                  {
                    translateY: toastAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [14, 0],
                    }),
                  },
                ],
              },
            ]}>
            <View
              style={[
                styles.toastIconWrap,
                { width: rs(28), height: rs(28), borderRadius: rs(14) },
              ]}>
              <Check size={rs(15)} color={APP_COLORS.deepMaroon} />
            </View>
            <Text style={[styles.toastText, { fontSize: rf(12) }]}>
              {toastMsg}
            </Text>
            <Pressable
              hitSlop={8}
              onPress={dismissToast}
              accessibilityRole="button"
              accessibilityLabel="Dismiss notification">
              <X size={rs(16)} color={APP_COLORS.amberSoft} />
            </Pressable>
          </Animated.View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: APP_COLORS.deepMaroon,
  },
  container: {
    flex: 1,
    backgroundColor: APP_COLORS.ivory,
  },
  toastBanner: {
    position: 'absolute',
    backgroundColor: APP_COLORS.deepMaroon,
    borderWidth: 1,
    borderColor: APP_COLORS.warmGold,
    borderRadius: 18,
    paddingHorizontal: 13,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    shadowColor: APP_COLORS.darkMaroon,
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.24,
    shadowRadius: 14,
    elevation: 10,
  },
  toastIconWrap: {
    backgroundColor: APP_COLORS.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toastText: {
    ...APP_FONT_STYLES.body,
    color: APP_COLORS.ivory,
    flex: 1,
  },
});
