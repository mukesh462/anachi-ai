import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, X } from 'lucide-react-native';

import { AllCategoriesGrid } from '@/components/home/AllCategoriesGrid';
import { FloatingCartBar } from '@/components/cart/FloatingCartBar';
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
  UI_TRANSLATIONS,
} from '@/data/nambaKadaiUiData';
import { useStore } from '@/context/StoreContext';
import { buildHomeSectionsFromApi } from '@/utils/catalogMapper';
import { HomeFeedSkeleton } from '@/components/ui/StoreSkeletonLoader';
import { CategoryListScreenView } from '@/screens/CategoryListScreenView';
import { CategoryProductsScreenView } from '@/screens/CategoryProductsScreenView';
import { CustomerOrderRecord } from '@/screens/OrderDetailsScreenView';
import { OrdersScreenView } from '@/screens/OrdersScreenView';
import { ProductDetailScreenView } from '@/screens/ProductDetailScreenView';
import {
  catalogApi,
  HomePromoBanner,
  mapApiCategoryToUiCategory,
  mapApiProductToUiProduct,
} from '@/services/apiClient';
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
  onOpenCart?: () => void;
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
  onOpenCart,
  onOpenSearch,
  onOpenAnachiAi,
  onLogout,
}: HomeScreenViewProps) {
  const { rs, rf, wp } = useResponsive();
  const { apiProducts } = useStore();
  const productSections = useMemo(
    () => buildHomeSectionsFromApi(apiProducts),
    [apiProducts]
  );
  const [internalCart, setInternalCart] = useState<Record<string, number>>({});
  const cart = externalCart ?? internalCart;
  const [activeTab, setActiveTab] = useState<'home' | 'categories'>('home');
  const [selectedProduct, setSelectedProduct] = useState<UiProduct | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<UiCategory['target'] | null>(null);
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string | undefined>(undefined);
  const [listViewTarget, setListViewTarget] = useState<{ title: string; slug: string } | null>(null);
  const [profileVisible, setProfileVisible] = useState(false);
  const [ordersVisible, setOrdersVisible] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [toastAnim] = useState(() => new Animated.Value(0));
  const [refreshing, setRefreshing] = useState(false);
  const [loadingHome, setLoadingHome] = useState(true);
  const [homePromo, setHomePromo] = useState<HomePromoBanner | null>(null);
  const [apiCategories, setApiCategories] = useState<UiCategory[]>([]);
  const [apiBestSellers, setApiBestSellers] = useState<UiProduct[] | null>(null);
  const [apiSections, setApiSections] = useState<
    Array<{ slug: string; titleEn: string; titleTa: string; items: UiProduct[] }>
  >([]);

  const loadHomeFeed = useCallback(async () => {
    try {
      const feed = await catalogApi.getHomeFeed();
      setHomePromo(feed.promoBanner);
      setApiCategories(feed.categories.map(mapApiCategoryToUiCategory));
      setApiBestSellers(feed.bestSellers.map(mapApiProductToUiProduct));
      setApiSections(
        feed.sections.map((sec) => ({
          slug: sec.slug,
          titleEn: sec.titleEn,
          titleTa: sec.titleTa,
          items: sec.items.map(mapApiProductToUiProduct),
        }))
      );
    } catch {
      // Keep fallback data from StoreContext / static catalog if offline
    } finally {
      setLoadingHome(false);
    }
  }, []);

  useEffect(() => {
    void loadHomeFeed();
  }, [loadHomeFeed]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadHomeFeed();
    setRefreshing(false);
  }, [loadHomeFeed]);

  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const dockAnim = useRef(new Animated.Value(1)).current;
  const lastScrollY = useRef(0);
  const dockVisibleRef = useRef(true);

  const handleMainScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = e.nativeEvent.contentOffset.y;
      const dy = y - lastScrollY.current;
      lastScrollY.current = y;

      if (y <= 12) {
        if (!dockVisibleRef.current) {
          dockVisibleRef.current = true;
          Animated.spring(dockAnim, {
            toValue: 1,
            useNativeDriver: true,
            tension: 85,
            friction: 12,
          }).start();
        }
        return;
      }

      if (dy > 8 && dockVisibleRef.current) {
        dockVisibleRef.current = false;
        Animated.timing(dockAnim, {
          toValue: 0,
          duration: 220,
          useNativeDriver: true,
        }).start();
      } else if (dy < -8 && !dockVisibleRef.current) {
        dockVisibleRef.current = true;
        Animated.spring(dockAnim, {
          toValue: 1,
          useNativeDriver: true,
          tension: 85,
          friction: 12,
        }).start();
      }
    },
    [dockAnim]
  );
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
    
  };

  const scrollToSection = useCallback((key: string) => {
    const y = sectionY.current[key] ?? 0;
    scrollRef.current?.scrollTo({ y: Math.max(0, y - 10), animated: true });
  }, []);

  const recordSectionLayout = useCallback(
    (key: string, y: number) => {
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

  const handleOrderAgainItems = useCallback(
    (items: CustomerOrderRecord['items']) => {
      items.forEach((item) => {
        handleUpdateQty(item.productId, item.units);
      });
    },
    [handleUpdateQty]
  );

  return (
    <View style={{ flex: 1 }}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.container}>
        {/* 1. Compact Header */}
        <HomeHeader
          lang={lang}
          userName={displayName}
          cartCount={totalCartCount}
          onPressSearch={onOpenSearch}
          onPressCart={() =>
            onOpenCart
              ? onOpenCart()
              : showToast(
                  lang === 'ta'
                    ? `உங்கள் கூடையில் ${totalCartCount} பொருட்கள் உள்ளன`
                    : `You have ${totalCartCount} items in your basket`
                )
          }
        />

        {/* Scrollable Sections */}
        <ScrollView
          ref={scrollRef}
          onScroll={handleMainScroll}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={APP_COLORS.deepMaroon}
            />
          }
          contentContainerStyle={{
            paddingHorizontal: wp(4),
            paddingTop: rs(14),
            paddingBottom: rs(118),
            gap: rs(18),
          }}>
          {/* 2. Promo Banner */}
          <PromoBannerCard lang={lang} promoBanner={homePromo} />

          {loadingHome ? (
            <HomeFeedSkeleton />
          ) : (
            <>
              {/* 3. Best Sellers */}
              <View
                onLayout={(e) => {
                  recordSectionLayout('bestseller', e.nativeEvent.layout.y);
                }}>
                <ProductSectionRow
                  title={`🔥 ${t.bestSellerTitle}`}
                  subtitle={t.bestSellerSub}
                  badgeText={t.seeAll}
                  items={apiBestSellers ?? productSections.bestseller}
                  lang={lang}
                  cart={cart}
                  onUpdateQty={handleUpdateQty}
                  onPressProduct={setSelectedProduct}
                  onPressSeeAll={() =>
                    setListViewTarget({
                      title: t.bestSellerTitle,
                      slug: 'all',
                    })
                  }
                />
              </View>

              {/* 4. All Categories Grid */}
              <View>
                <AllCategoriesGrid
                  lang={lang}
                  categories={apiCategories}
                  onSelectCategory={(target, slug) => {
                    const matched = apiCategories.find(
                      (c) => c.slug === slug || c.target === target
                    );
                    const catTitle = matched
                      ? lang === 'ta'
                        ? matched.ta
                        : matched.en
                      : t.shopByCatTitle;
                    setListViewTarget({
                      title: catTitle,
                      slug: slug || target,
                    });
                  }}
                />
              </View>

              {apiSections.length > 0 ? (
                apiSections.map((sec) => (
                  <View
                    key={sec.slug}
                    onLayout={(e) => {
                      recordSectionLayout(sec.slug, e.nativeEvent.layout.y);
                    }}>
                    <ProductSectionRow
                      title={lang === 'ta' ? sec.titleTa : sec.titleEn}
                      badgeText={t.seeAll}
                      items={sec.items}
                      lang={lang}
                      cart={cart}
                      onUpdateQty={handleUpdateQty}
                      onPressProduct={setSelectedProduct}
                      onPressSeeAll={() =>
                        setListViewTarget({
                          title: lang === 'ta' ? sec.titleTa : sec.titleEn,
                          slug: sec.slug,
                        })
                      }
                    />
                  </View>
                ))
              ) : (
            <>
              {/* 5. Dairy Products */}
              <View
                onLayout={(e) => {
                  recordSectionLayout('dairy', e.nativeEvent.layout.y);
                }}>
                <ProductSectionRow
                  title={`🥛 ${t.dairyTitle}`}
                  badgeText={t.freshDailyBadge}
                  items={productSections.dairy}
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
                  items={productSections.masala}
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
                  items={productSections.vegfruits}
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
                  items={productSections.rice}
                  lang={lang}
                  cart={cart}
                  onUpdateQty={handleUpdateQty}
                  onPressProduct={setSelectedProduct}
                />
              </View>
            </>
          )}
          </>
          )}
        </ScrollView>

        {onOpenCart && (
          <Animated.View
            pointerEvents="box-none"
            style={[
              styles.floatingCartAnimWrap,
              {
                bottom: showBottomDock ? rs(86) : rs(16),
                transform: showBottomDock
                  ? [
                      {
                        translateY: dockAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [rs(70), 0],
                        }),
                      },
                    ]
                  : [],
              },
            ]}>
            <FloatingCartBar
              cart={cart}
              lang={lang}
              variant="compact"
              onPressCart={onOpenCart}
            />
          </Animated.View>
        )}

        {/* Floating Bottom Dock (smoothly hides on scroll up, appears on scroll down) */}
        {showBottomDock && (
          <Animated.View
            pointerEvents="box-none"
            style={[
              styles.floatingDockAnimWrap,
              {
                opacity: dockAnim,
                transform: [
                  {
                    translateY: dockAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [rs(110), 0],
                    }),
                  },
                ],
              },
            ]}>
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
              onPressOrders={() => setOrdersVisible(true)}
              onPressProfile={() => setProfileVisible(true)}
            />
          </Animated.View>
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

      {selectedProduct && (
        <View style={styles.overlayScreen}>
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
        </View>
      )}

      {listViewTarget && (
        <View style={styles.overlayScreen}>
          <CategoryListScreenView
            title={listViewTarget.title}
            categorySlug={listViewTarget.slug}
            lang={lang}
            cart={cart}
            onUpdateQty={handleUpdateQty}
            onOpenCart={onOpenCart}
            onOpenSearch={() => {
              setListViewTarget(null);
              onOpenSearch?.();
            }}
            onBack={() => setListViewTarget(null)}
          />
        </View>
      )}

      {selectedCategory && (
        <View style={styles.overlayScreen}>
          <CategoryProductsScreenView
            initialCategory={selectedCategory}
            initialCategorySlug={selectedCategorySlug}
            categories={apiCategories}
            lang={lang}
            cart={cart}
            onUpdateQty={handleUpdateQty}
            onOpenCart={onOpenCart}
            onOpenSearch={() => {
              setSelectedCategory(null);
              setSelectedCategorySlug(undefined);
              onOpenSearch?.();
            }}
            onBack={() => {
              setSelectedCategory(null);
              setSelectedCategorySlug(undefined);
            }}
          />
        </View>
      )}

      {ordersVisible && (
        <View style={styles.overlayScreen}>
          <OrdersScreenView
            lang={lang}
            onBack={() => setOrdersVisible(false)}
            onOrderAgainItems={handleOrderAgainItems}
          />
        </View>
      )}

      {profileVisible && (
        <View style={styles.overlayScreen}>
          <ProfileScreenView
            lang={lang}
            userName={displayName}
            phone={phone}
            onBack={() => setProfileVisible(false)}
            onOrderAgainItems={handleOrderAgainItems}
            onLogout={() => {
              setProfileVisible(false);
              onLogout?.();
            }}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  floatingCartAnimWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 35,
  },
  floatingDockAnimWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 30,
  },
  overlayScreen: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 50,
  },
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
