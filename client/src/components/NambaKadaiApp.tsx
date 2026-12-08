import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Check,
  ChevronLeft,
  Grid2x2,
  Home,
  MapPin,
  Mic,
  Search,
  ShoppingBag,
  ShoppingCart,
  User,
  X,
} from 'lucide-react-native';

import {
  ALL_UI_PRODUCTS,
  AppLang,
  HOME_CATEGORIES,
  UI_PRODUCTS,
  UI_TRANSLATIONS,
  UiProduct,
} from '@/data/nambaKadaiUiData';

type ScreenMode = 'splash' | 'auth' | 'home' | 'search';
type AuthStep = 'login' | 'signup' | 'otp';

interface NambaKadaiAppProps {
  onOpenVoice: () => void;
}

const BRAND = {
  maroon: '#800000',
  deepMaroon: '#6B1218',
  darkMaroon: '#4A090E',
  gold: '#FFD700',
  warmGold: '#F4C430',
  ivory: '#FFFDF7',
};

export function NambaKadaiApp({ onOpenVoice }: NambaKadaiAppProps) {
  const [screen, setScreen] = useState<ScreenMode>('splash');
  const [authStep, setAuthStep] = useState<AuthStep>('login');
  const [lang, setLang] = useState<AppLang>('ta');
  const [langModalVisible, setLangModalVisible] = useState(false);
  const [ordersModalVisible, setOrdersModalVisible] = useState(false);
  const [profileModalVisible, setProfileModalVisible] = useState(false);

  const [splashProgress, setSplashProgress] = useState(0);
  const [userName, setUserName] = useState('');
  const [mobile, setMobile] = useState('');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '']);
  const [authError, setAuthError] = useState<string | null>(null);

  const [cart, setCart] = useState<Record<string, number>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'home' | 'categories'>('home');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [searchTermIdx, setSearchTermIdx] = useState(0);
  const [anachiPromptIdx, setAnachiPromptIdx] = useState(0);

  const homeScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const sectionOffsets = useRef<Record<string, number>>({});

  const t = (key: string) => UI_TRANSLATIONS[lang][key] ?? key;

  const displayName = useMemo(() => {
    if (userName.trim()) return userName.trim();
    return lang === 'ta' ? 'கார்த்திக்' : 'Karthik';
  }, [userName, lang]);

  const totalCartCount = useMemo(
    () => Object.values(cart).reduce((sum, q) => sum + q, 0),
    [cart]
  );

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  };

  // Splash auto-advance
  useEffect(() => {
    if (screen !== 'splash') return;
    setSplashProgress(0);
    const interval = setInterval(() => {
      setSplashProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + 8;
      });
    }, 120);

    const timer = setTimeout(() => {
      setScreen('auth');
      setLangModalVisible(true);
    }, 1800);

    return () => {
      clearInterval(interval);
      clearTimeout(timer);
    };
  }, [screen]);

  // Animated search placeholder & Anachi prompt
  useEffect(() => {
    if (screen !== 'home') return;
    const sTimer = setInterval(() => {
      setSearchTermIdx((i) => (i + 1) % 3);
    }, 2400);
    const pTimer = setInterval(() => {
      setAnachiPromptIdx((i) => (i + 1) % 3);
    }, 2200);
    return () => {
      clearInterval(sTimer);
      clearInterval(pTimer);
    };
  }, [screen]);

  const animatedSearchTerm = useMemo(() => {
    const terms =
      lang === 'ta'
        ? ['"பிரியாணி அரிசி"', '"பசும்பால்"', '"மசாலா பொடிகள்"']
        : ['"briyani rice"', '"milk"', '"masala"'];
    return terms[searchTermIdx];
  }, [lang, searchTermIdx]);

  const anachiPrompt = useMemo(() => {
    const list =
      lang === 'ta'
        ? ['என்ன வேணும்?', 'கேளுங்க...', 'பொருள் சொல்லுங்க']
        : ['Ask me...', 'Need items?', 'Speak now...'];
    return list[anachiPromptIdx];
  }, [lang, anachiPromptIdx]);

  const updateCartQty = (id: string, delta: number) => {
    setCart((prev) => {
      const next = Math.max(0, (prev[id] || 0) + delta);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: next };
    });
    if (delta > 0) {
      showToast(
        lang === 'ta'
          ? 'கூடையில் சேர்க்கப்பட்டது! 🛒'
          : 'Added to Anachi Kadai basket! 🛒'
      );
    }
  };

  const handleLoginNext = () => {
    if (mobile.replace(/\D/g, '').length !== 10) {
      setAuthError(t('mobileErr'));
      return;
    }
    setAuthError(null);
    setAuthStep('otp');
  };

  const handleSignupNext = () => {
    if (userName.trim().length < 2) {
      setAuthError(t('nameErr'));
      return;
    }
    if (mobile.replace(/\D/g, '').length !== 10) {
      setAuthError(t('mobileErr'));
      return;
    }
    setAuthError(null);
    setAuthStep('otp');
  };

  const handleVerifyOtp = () => {
    if (otpDigits.join('') === '1234') {
      setAuthError(null);
      setScreen('home');
      showToast(
        lang === 'ta'
          ? 'வரவேற்கிறோம்! அண்ணாச்சி கடை 🏪'
          : 'Welcome to Anachi Kadai! 🏪'
      );
    } else {
      setAuthError(t('otpErr'));
    }
  };

  const scrollToSection = (key: string) => {
    const y = sectionOffsets.current[key] ?? 0;
    homeScrollRef.current?.scrollTo({ y: Math.max(0, y - 8), animated: true });
  };

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return ALL_UI_PRODUCTS.filter(
      (p) =>
        p.ta.toLowerCase().includes(q) || p.en.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const renderProductCard = (item: UiProduct, compactGrid = false) => {
    const qty = cart[item.id] || 0;
    const title = lang === 'ta' ? item.ta : item.en;
    const weight = lang === 'ta' ? item.weightTa : item.weightEn;
    const tag = lang === 'ta' ? item.tagTa : item.tagEn;

    return (
      <View
        key={item.id}
        style={[
          styles.productCard,
          compactGrid ? styles.productCardGrid : styles.productCardRow,
        ]}>
        {tag && !compactGrid && (
          <View style={styles.tagBadge}>
            <Text style={styles.tagBadgeText}>{tag}</Text>
          </View>
        )}

        <View style={styles.productEmojiBox}>
          <Text style={{ fontSize: 26 }}>{item.emoji}</Text>
        </View>

        <Text style={styles.productTitle} numberOfLines={2}>
          {title}
        </Text>
        <Text style={styles.productWeight}>{weight}</Text>

        <View style={styles.productBottom}>
          <View style={styles.priceRow}>
            <Text style={styles.priceText}>₹{item.price}</Text>
            <Text style={styles.mrpText}>₹{item.mrp}</Text>
          </View>

          {qty === 0 ? (
            <Pressable
              style={styles.addBtn}
              onPress={() => updateCartQty(item.id, 1)}>
              <Text style={styles.addBtnText}>
                {lang === 'ta' ? '+ சேர்' : '+ ADD'}
              </Text>
            </Pressable>
          ) : (
            <View style={styles.stepperBox}>
              <Pressable
                style={styles.stepperBtn}
                onPress={() => updateCartQty(item.id, -1)}>
                <Text style={styles.stepperText}>-</Text>
              </Pressable>
              <Text style={styles.stepperText}>{qty}</Text>
              <Pressable
                style={styles.stepperBtn}
                onPress={() => updateCartQty(item.id, 1)}>
                <Text style={styles.stepperText}>+</Text>
              </Pressable>
            </View>
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      {/* ==================== 1. SPLASH SCREEN ==================== */}
      {screen === 'splash' && (
        <View style={styles.splashContainer}>
          <View style={styles.splashTop}>
            <Pressable
              style={styles.skipPill}
              onPress={() => {
                setScreen('auth');
                setLangModalVisible(true);
              }}>
              <Text style={styles.skipPillText}>{t('skipBtn')}</Text>
            </Pressable>
          </View>

          <View style={styles.splashCenter}>
            <View style={styles.splashLogoOuter}>
              <View style={styles.splashLogoInner}>
                <Text style={{ fontSize: 44 }}>🏪</Text>
              </View>
            </View>
            <Text style={styles.splashTitle}>அண்ணாச்சி கடை</Text>
            <Text style={styles.splashSub}>ANACHI KADAI</Text>
            <Text style={styles.splashTagline}>{t('splashTagline')}</Text>
          </View>

          <View style={styles.splashProgressWrap}>
            <View style={styles.splashProgressTrack}>
              <View
                style={[
                  styles.splashProgressFill,
                  { width: `${splashProgress}%` },
                ]}
              />
            </View>
            <Text style={styles.splashLoading}>{t('loadingText')}</Text>
          </View>
        </View>
      )}

      {/* ==================== 2. AUTH SCREEN ==================== */}
      {screen === 'auth' && (
        <View style={styles.ivoryContainer}>
          <View style={styles.authHeader}>
            <View style={styles.authHeaderTop}>
              <View style={styles.authBrandRow}>
                <View style={styles.miniLogoOuter}>
                  <Text style={{ fontSize: 15 }}>🏪</Text>
                </View>
                <Text style={styles.authBrandText}>
                  அண்ணாச்சி கடை • ANACHI KADAI
                </Text>
              </View>
              <Pressable
                style={styles.langPillBtn}
                onPress={() => setLangModalVisible(true)}>
                <Text style={styles.langPillText}>
                  {lang === 'ta' ? 'தமிழ் / EN' : 'EN / தமிழ்'}
                </Text>
              </Pressable>
            </View>
            <Text style={styles.authTitle}>
              {authStep === 'signup'
                ? t('signupHeaderHeading')
                : t('welcomeHeading')}
            </Text>
            <Text style={styles.authSub}>
              {authStep === 'signup'
                ? t('signupHeaderSub')
                : t('welcomeSub')}
            </Text>
          </View>

          <ScrollView contentContainerStyle={styles.authBody}>
            {authStep === 'login' && (
              <View style={styles.authCard}>
                <View style={styles.badgeGold}>
                  <Text style={styles.badgeGoldText}>{t('loginBadge')}</Text>
                </View>
                <Text style={styles.cardHeading}>{t('mobileTitle')}</Text>
                <Text style={styles.cardSub}>{t('mobileDesc')}</Text>

                <Text style={styles.inputLabel}>{t('mobileLabel')}</Text>
                <View style={styles.phoneInputRow}>
                  <View style={styles.countryCode}>
                    <Text style={styles.countryCodeText}>+91</Text>
                  </View>
                  <TextInput
                    style={styles.phoneInput}
                    keyboardType="phone-pad"
                    maxLength={10}
                    placeholder="98765 43210"
                    placeholderTextColor="#9CA3AF"
                    value={mobile}
                    onChangeText={(v) => {
                      setMobile(v.replace(/[^0-9]/g, ''));
                      setAuthError(null);
                    }}
                  />
                </View>

                {authError && <Text style={styles.errorText}>{authError}</Text>}

                <Pressable style={styles.goldCta} onPress={handleLoginNext}>
                  <Text style={styles.goldCtaText}>{t('nextBtn')} ➔</Text>
                </Pressable>

                <View style={styles.switchAuthDivider} />
                <Pressable
                  style={styles.switchAuthRow}
                  onPress={() => {
                    setAuthError(null);
                    setAuthStep('signup');
                  }}>
                  <Text style={styles.switchAuthText}>
                    {t('newUserPrompt')}{' '}
                    <Text style={styles.switchAuthLink}>{t('signUpLink')}</Text>
                  </Text>
                </Pressable>
              </View>
            )}

            {authStep === 'signup' && (
              <View style={styles.authCard}>
                <View style={styles.badgeGold}>
                  <Text style={styles.badgeGoldText}>{t('signupBadge')}</Text>
                </View>
                <Text style={styles.cardHeading}>{t('signupTitle')}</Text>
                <Text style={styles.cardSub}>{t('signupDesc')}</Text>

                <Text style={styles.inputLabel}>{t('nameLabel')}</Text>
                <TextInput
                  style={styles.textField}
                  placeholder="கார்த்திக் / Karthik"
                  placeholderTextColor="#9CA3AF"
                  value={userName}
                  onChangeText={(v) => {
                    setUserName(v);
                    setAuthError(null);
                  }}
                />

                <Text style={styles.inputLabel}>{t('mobileLabel')}</Text>
                <View style={styles.phoneInputRow}>
                  <View style={styles.countryCode}>
                    <Text style={styles.countryCodeText}>+91</Text>
                  </View>
                  <TextInput
                    style={styles.phoneInput}
                    keyboardType="phone-pad"
                    maxLength={10}
                    placeholder="98765 43210"
                    placeholderTextColor="#9CA3AF"
                    value={mobile}
                    onChangeText={(v) => {
                      setMobile(v.replace(/[^0-9]/g, ''));
                      setAuthError(null);
                    }}
                  />
                </View>

                {authError && <Text style={styles.errorText}>{authError}</Text>}

                <Pressable style={styles.goldCta} onPress={handleSignupNext}>
                  <Text style={styles.goldCtaText}>{t('getOtpBtn')}</Text>
                </Pressable>

                <Pressable
                  style={styles.switchAuthRow}
                  onPress={() => {
                    setAuthError(null);
                    setAuthStep('login');
                  }}>
                  <Text style={styles.switchAuthText}>
                    {t('alreadyUserPrompt')}{' '}
                    <Text style={styles.switchAuthLink}>{t('loginLink')}</Text>
                  </Text>
                </Pressable>
              </View>
            )}

            {authStep === 'otp' && (
              <View style={styles.authCard}>
                <View style={styles.otpTopRow}>
                  <Pressable
                    style={styles.backChip}
                    onPress={() => setAuthStep('login')}>
                    <Text style={styles.backChipText}>
                      ‹ {t('editBackBtn')}
                    </Text>
                  </Pressable>
                  <View style={styles.badgeGold}>
                    <Text style={styles.badgeGoldText}>Demo OTP: 1234</Text>
                  </View>
                </View>

                <Text style={styles.cardHeading}>{t('otpTitle')}</Text>
                <Text style={styles.cardSub}>
                  +91 {mobile || '9876543210'} {t('otpSentTo')}
                </Text>

                <View style={styles.otpRow}>
                  {otpDigits.map((digit, idx) => (
                    <TextInput
                      key={idx}
                      style={styles.otpBox}
                      keyboardType="number-pad"
                      maxLength={1}
                      value={digit}
                      onChangeText={(v) => {
                        const clean = v.replace(/[^0-9]/g, '');
                        const next = [...otpDigits];
                        next[idx] = clean;
                        setOtpDigits(next);
                        setAuthError(null);
                      }}
                    />
                  ))}
                </View>

                {authError && <Text style={styles.errorText}>{authError}</Text>}

                <Pressable style={styles.maroonCta} onPress={handleVerifyOtp}>
                  <Text style={styles.maroonCtaText}>
                    {t('verifyLoginBtn')} ✓
                  </Text>
                </Pressable>

                <Pressable
                  style={styles.autoFillBtn}
                  onPress={() => {
                    setOtpDigits(['1', '2', '3', '4']);
                    setAuthError(null);
                  }}>
                  <Text style={styles.autoFillText}>{t('autoFillDemo')}</Text>
                </Pressable>
              </View>
            )}

            <Text style={styles.securityFooterText}>
              {t('securityFooter')}
            </Text>
          </ScrollView>
        </View>
      )}

      {/* ==================== 3. HOME SCREEN ==================== */}
      {screen === 'home' && (
        <View style={styles.ivoryContainer}>
          {/* Compact Maroon Header */}
          <View style={styles.homeHeader}>
            <View style={styles.homeHeaderTop}>
              <View style={styles.userLeft}>
                <View style={styles.avatarOuter}>
                  <View style={styles.avatarInner}>
                    <Text style={styles.avatarInitial}>
                      {displayName.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.greetingText} numberOfLines={1}>
                    {lang === 'ta'
                      ? `வணக்கம் ${displayName} 👋`
                      : `Hi ${displayName} 👋`}
                  </Text>
                  <View style={styles.addressRow}>
                    <MapPin size={11} color={BRAND.gold} />
                    <Text style={styles.addressText}>{t('userAddress')}</Text>
                  </View>
                </View>
              </View>

              <Pressable
                style={styles.cartIconBtn}
                onPress={() =>
                  showToast(
                    lang === 'ta'
                      ? `உங்கள் கூடையில் ${totalCartCount} பொருட்கள் உள்ளன`
                      : `You have ${totalCartCount} items in your basket`
                  )
                }>
                <ShoppingCart size={16} color={BRAND.deepMaroon} />
                <View style={styles.cartBadge}>
                  <Text style={styles.cartBadgeText}>{totalCartCount}</Text>
                </View>
              </Pressable>
            </View>

            {/* Search Bar Button */}
            <Pressable
              style={styles.searchBarBtn}
              onPress={() => setScreen('search')}>
              <Search size={15} color={BRAND.maroon} />
              <Text style={styles.searchBarPrefix}>{t('searchPrefix')}</Text>
              <Text style={styles.searchBarTerm}>{animatedSearchTerm}</Text>
            </Pressable>
          </View>

          {/* Scrollable Body */}
          <ScrollView
            ref={homeScrollRef}
            contentContainerStyle={styles.homeScrollBody}
            showsVerticalScrollIndicator={false}>
            {/* Promo Banner */}
            <View style={styles.promoBanner}>
              <View style={{ flex: 1 }}>
                <View style={styles.promoPill}>
                  <Text style={styles.promoPillText}>{t('promoBadge')}</Text>
                </View>
                <Text style={styles.promoTitle}>{t('promoTitle')}</Text>
                <Text style={styles.promoSub}>{t('promoSub')}</Text>
              </View>
              <View style={styles.promoEmojiBox}>
                <Text style={{ fontSize: 24 }}>🍛</Text>
              </View>
            </View>

            {/* Best Sellers */}
            <View
              onLayout={(e) => {
                sectionOffsets.current.bestseller = e.nativeEvent.layout.y;
              }}>
              <View style={styles.sectionHeader}>
                <View>
                  <Text style={styles.sectionTitle}>
                    🔥 {t('bestSellerTitle')}
                  </Text>
                  <Text style={styles.sectionSub}>{t('bestSellerSub')}</Text>
                </View>
                <View style={styles.seeAllBadge}>
                  <Text style={styles.seeAllText}>{t('seeAll')}</Text>
                </View>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalRow}>
                {UI_PRODUCTS.bestseller.map((p) => renderProductCard(p))}
              </ScrollView>
            </View>

            {/* All Categories 4-Col Grid */}
            <View
              onLayout={(e) => {
                sectionOffsets.current.categories = e.nativeEvent.layout.y;
              }}>
              <Text style={styles.sectionTitle}>{t('shopByCatTitle')}</Text>
              <View style={styles.catGrid}>
                {HOME_CATEGORIES.map((cat) => (
                  <Pressable
                    key={cat.id}
                    style={styles.catItem}
                    onPress={() => scrollToSection(cat.target)}>
                    <View
                      style={[styles.catIconBox, { backgroundColor: cat.bg }]}>
                      <Text style={{ fontSize: 22 }}>{cat.emoji}</Text>
                    </View>
                    <Text style={styles.catLabel} numberOfLines={1}>
                      {lang === 'ta' ? cat.ta : cat.en}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* Dairy */}
            <View
              onLayout={(e) => {
                sectionOffsets.current.dairy = e.nativeEvent.layout.y;
              }}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>🥛 {t('dairyTitle')}</Text>
                <View style={styles.seeAllBadge}>
                  <Text style={styles.seeAllText}>{t('freshDailyBadge')}</Text>
                </View>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalRow}>
                {UI_PRODUCTS.dairy.map((p) => renderProductCard(p))}
              </ScrollView>
            </View>

            {/* Masala */}
            <View
              onLayout={(e) => {
                sectionOffsets.current.masala = e.nativeEvent.layout.y;
              }}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>🌶️ {t('masalaTitle')}</Text>
                <View style={styles.seeAllBadge}>
                  <Text style={styles.seeAllText}>{t('pureSpicesBadge')}</Text>
                </View>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalRow}>
                {UI_PRODUCTS.masala.map((p) => renderProductCard(p))}
              </ScrollView>
            </View>

            {/* Veg & Fruits */}
            <View
              onLayout={(e) => {
                sectionOffsets.current.vegfruits = e.nativeEvent.layout.y;
              }}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>
                  🥬 {t('vegFruitsTitle')}
                </Text>
                <View style={styles.seeAllBadge}>
                  <Text style={styles.seeAllText}>{t('farmFreshBadge')}</Text>
                </View>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalRow}>
                {UI_PRODUCTS.vegfruits.map((p) => renderProductCard(p))}
              </ScrollView>
            </View>

            {/* Rice */}
            <View
              onLayout={(e) => {
                sectionOffsets.current.rice = e.nativeEvent.layout.y;
              }}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>🌾 {t('riceTitle')}</Text>
                <View style={styles.seeAllBadge}>
                  <Text style={styles.seeAllText}>{t('topQualityBadge')}</Text>
                </View>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalRow}>
                {UI_PRODUCTS.rice.map((p) => renderProductCard(p))}
              </ScrollView>
            </View>
          </ScrollView>

          {/* Floating Bottom Dock + Hero Anachi AI Diamond Button */}
          <View style={styles.dockWrap}>
            <View style={styles.dockBar}>
              <Pressable
                style={styles.dockTab}
                onPress={() => {
                  setActiveTab('home');
                  homeScrollRef.current?.scrollTo({ y: 0, animated: true });
                }}>
                <View
                  style={[
                    styles.dockIconPill,
                    activeTab === 'home' && styles.dockIconPillActive,
                  ]}>
                  <Home
                    size={16}
                    color={
                      activeTab === 'home'
                        ? BRAND.gold
                        : 'rgba(254,243,199,0.75)'
                    }
                  />
                </View>
                <Text
                  style={[
                    styles.dockLabel,
                    activeTab === 'home' && styles.dockLabelActive,
                  ]}>
                  {t('navHome')}
                </Text>
              </Pressable>

              <Pressable
                style={styles.dockTab}
                onPress={() => {
                  setActiveTab('categories');
                  scrollToSection('categories');
                }}>
                <View
                  style={[
                    styles.dockIconPill,
                    activeTab === 'categories' && styles.dockIconPillActive,
                  ]}>
                  <Grid2x2
                    size={16}
                    color={
                      activeTab === 'categories'
                        ? BRAND.gold
                        : 'rgba(254,243,199,0.75)'
                    }
                  />
                </View>
                <Text
                  style={[
                    styles.dockLabel,
                    activeTab === 'categories' && styles.dockLabelActive,
                  ]}>
                  {t('navCategories')}
                </Text>
              </Pressable>

              {/* Center Spacer for Hero Anachi AI */}
              <Pressable style={styles.dockCenterSlot} onPress={onOpenVoice}>
                <View style={styles.anachiLabelBadge}>
                  <Text style={styles.anachiLabelText}>
                    {t('navAnachiAi')}
                  </Text>
                </View>
              </Pressable>

              <Pressable
                style={styles.dockTab}
                onPress={() => setOrdersModalVisible(true)}>
                <View style={styles.dockIconPill}>
                  <ShoppingBag size={16} color="rgba(254,243,199,0.75)" />
                </View>
                <Text style={styles.dockLabel}>{t('navOrders')}</Text>
              </Pressable>

              <Pressable
                style={styles.dockTab}
                onPress={() => setProfileModalVisible(true)}>
                <View style={styles.dockIconPill}>
                  <User size={16} color="rgba(254,243,199,0.75)" />
                </View>
                <Text style={styles.dockLabel}>{t('navProfile')}</Text>
              </Pressable>
            </View>

            {/* Elevated Diamond Anachi AI Mic Orb */}
            <View style={styles.anachiOrbWrap} pointerEvents="box-none">
              <Pressable style={styles.anachiPromptPill} onPress={onOpenVoice}>
                <Text style={styles.anachiPromptText}>{anachiPrompt}</Text>
              </Pressable>
              <Pressable style={styles.anachiDiamond} onPress={onOpenVoice}>
                <View style={styles.anachiDiamondInner}>
                  <View style={{ transform: [{ rotate: '-45deg' }] }}>
                    <Mic size={24} color={BRAND.gold} />
                  </View>
                </View>
              </Pressable>
            </View>
          </View>
        </View>
      )}

      {/* ==================== 4. DEDICATED SEARCH SCREEN ==================== */}
      {screen === 'search' && (
        <View style={styles.ivoryContainer}>
          <View style={styles.searchHeader}>
            <View style={styles.searchInputBox}>
              <Pressable
                style={styles.backIconBtn}
                onPress={() => setScreen('home')}>
                <ChevronLeft size={18} color={BRAND.maroon} />
              </Pressable>
              <TextInput
                style={styles.searchInputField}
                placeholder={t('searchInputPlaceholder')}
                placeholderTextColor="rgba(107,18,24,0.45)"
                value={searchQuery}
                onChangeText={setSearchQuery}
                autoFocus
              />
              {searchQuery.length > 0 && (
                <Pressable
                  style={styles.clearBtn}
                  onPress={() => setSearchQuery('')}>
                  <X size={14} color={BRAND.maroon} />
                </Pressable>
              )}
            </View>
          </View>

          <ScrollView contentContainerStyle={styles.searchBody}>
            {searchQuery.trim().length === 0 ? (
              <View style={{ gap: 16 }}>
                <View style={styles.storyCard}>
                  <View style={styles.storyIcon}>
                    <Text style={{ fontSize: 22 }}>🧺</Text>
                  </View>
                  <View style={styles.storyBadge}>
                    <Text style={styles.storyBadgeText}>
                      {t('searchEmptyBadge')}
                    </Text>
                  </View>
                  <Text style={styles.storyTitle}>{t('searchEmptyTitle')}</Text>
                  <Text style={styles.storySub}>{t('searchEmptySub')}</Text>
                </View>

                <View style={{ gap: 8 }}>
                  <Text style={styles.sectionTitle}>
                    ⚡ {t('trendingSearchTitle')}
                  </Text>
                  <View style={styles.chipsWrap}>
                    {(lang === 'ta'
                      ? ['பால்', 'பிரியாணி அரிசி', 'மசாலா', 'நெய்', 'தக்காளி', 'தயிர்']
                      : ['Milk', 'Briyani Rice', 'Masala', 'Ghee', 'Tomato', 'Curd']
                    ).map((word) => (
                      <Pressable
                        key={word}
                        style={styles.trendingChip}
                        onPress={() => setSearchQuery(word)}>
                        <Text style={styles.trendingChipText}>↗ {word}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>

                <View style={{ gap: 8 }}>
                  <Text style={styles.sectionTitle}>
                    {t('popularPicksTitle')}
                  </Text>
                  <View style={styles.grid3Col}>
                    {ALL_UI_PRODUCTS.slice(0, 6).map((p) =>
                      renderProductCard(p, true)
                    )}
                  </View>
                </View>
              </View>
            ) : searchMatches.length === 0 ? (
              <View style={styles.noMatchCard}>
                <Text style={{ fontSize: 32 }}>🧐</Text>
                <Text style={styles.noMatchTitle}>{t('noMatchTitle')}</Text>
                <Text style={styles.noMatchSub}>{t('noMatchSub')}</Text>
                <Pressable
                  style={styles.goldCta}
                  onPress={() => {
                    setScreen('home');
                    onOpenVoice();
                  }}>
                  <Text style={styles.goldCtaText}>{t('askAnachiBtn')}</Text>
                </Pressable>
              </View>
            ) : (
              <View style={{ gap: 12 }}>
                <Text style={styles.sectionTitle}>
                  {lang === 'ta'
                    ? `"${searchQuery}" தொடர்புடைய பொருட்கள் (${searchMatches.length})`
                    : `Showing results for "${searchQuery}" (${searchMatches.length})`}
                </Text>
                <View style={styles.grid3Col}>
                  {searchMatches.map((p) => renderProductCard(p, true))}
                </View>
              </View>
            )}
          </ScrollView>
        </View>
      )}

      {/* ==================== LANGUAGE MODAL ==================== */}
      <Modal
        visible={langModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setLangModalVisible(false)}>
        <View style={styles.modalBackdropCenter}>
          <View style={styles.langCard}>
            <View style={styles.langIcon}>
              <Text style={{ fontSize: 20 }}>🌐</Text>
            </View>
            <Text style={styles.langTitle}>மொழியைத் தேர்ந்தெடுக்கவும்</Text>
            <Text style={styles.langSub}>Choose your preferred language</Text>

            <Pressable
              style={[
                styles.langOption,
                lang === 'ta' && styles.langOptionActive,
              ]}
              onPress={() => setLang('ta')}>
              <View>
                <Text style={styles.langOptionTitle}>தமிழ் (Tamil)</Text>
                <Text style={styles.langOptionSub}>
                  முழு ஆப்பும் தமிழில் இயங்கும்
                </Text>
              </View>
              {lang === 'ta' && (
                <View style={styles.checkCircle}>
                  <Check size={14} color={BRAND.gold} />
                </View>
              )}
            </Pressable>

            <Pressable
              style={[
                styles.langOption,
                lang === 'en' && styles.langOptionActive,
              ]}
              onPress={() => setLang('en')}>
              <View>
                <Text style={styles.langOptionTitle}>English</Text>
                <Text style={styles.langOptionSub}>Entire app in English</Text>
              </View>
              {lang === 'en' && (
                <View style={styles.checkCircle}>
                  <Check size={14} color={BRAND.gold} />
                </View>
              )}
            </Pressable>

            <Pressable
              style={styles.maroonCta}
              onPress={() => setLangModalVisible(false)}>
              <Text style={styles.maroonCtaText}>{t('continueLangBtn')}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* ==================== ORDERS MODAL ==================== */}
      <Modal
        visible={ordersModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setOrdersModalVisible(false)}>
        <View style={styles.modalBackdropBottom}>
          <View style={styles.drawerCard}>
            <View style={styles.drawerHeader}>
              <Text style={styles.drawerHeaderTitle}>
                📦 {t('myOrdersHeader')}
              </Text>
              <Pressable onPress={() => setOrdersModalVisible(false)}>
                <X size={18} color="#FFFFFF" />
              </Pressable>
            </View>
            <View style={styles.drawerBody}>
              <View style={styles.orderItemBox}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.orderItemTitle}>
                    {t('recentOrderTitle')}
                  </Text>
                  <Text style={styles.orderItemSub}>
                    {t('recentOrderDesc')}
                  </Text>
                </View>
                <View style={styles.deliveredPill}>
                  <Text style={styles.deliveredText}>
                    {t('deliveredBadge')}
                  </Text>
                </View>
              </View>
              <View style={styles.orderItemBox}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.orderItemTitle}>
                    {t('prevOrderTitle')}
                  </Text>
                  <Text style={styles.orderItemSub}>{t('prevOrderDesc')}</Text>
                </View>
                <View style={styles.deliveredPill}>
                  <Text style={styles.deliveredText}>
                    {t('deliveredBadge')}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* ==================== PROFILE MODAL ==================== */}
      <Modal
        visible={profileModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setProfileModalVisible(false)}>
        <View style={styles.modalBackdropBottom}>
          <View style={styles.drawerCard}>
            <View style={styles.drawerHeader}>
              <View style={styles.profileRow}>
                <View style={styles.profileAvatar}>
                  <Text style={{ fontSize: 16 }}>👤</Text>
                </View>
                <View>
                  <Text style={styles.drawerHeaderTitle}>{displayName}</Text>
                  <Text style={styles.profilePhone}>
                    +91 {mobile || '98765 43210'}
                  </Text>
                </View>
              </View>
              <Pressable onPress={() => setProfileModalVisible(false)}>
                <X size={18} color="#FFFFFF" />
              </Pressable>
            </View>

            <View style={styles.drawerBody}>
              <View style={styles.orderItemBox}>
                <Text style={{ fontSize: 16 }}>📍</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.orderItemSub}>
                    {t('savedAddrLabel')}
                  </Text>
                  <Text style={styles.orderItemTitle}>{t('userAddress')}</Text>
                </View>
              </View>

              <View style={styles.profileActions}>
                <Pressable
                  style={styles.langSwitchBtn}
                  onPress={() => {
                    setProfileModalVisible(false);
                    setLangModalVisible(true);
                  }}>
                  <Text style={styles.langSwitchText}>
                    {t('changeLangBtn')}
                  </Text>
                </Pressable>
                <Pressable
                  style={styles.logoutBtn}
                  onPress={() => {
                    setProfileModalVisible(false);
                    setAuthStep('login');
                    setScreen('auth');
                  }}>
                  <Text style={styles.logoutText}>{t('logoutBtn')}</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* ==================== TOAST ==================== */}
      {toastMsg && (
        <View style={styles.toastBanner}>
          <View style={styles.toastDot} />
          <Text style={styles.toastText}>{toastMsg}</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: BRAND.deepMaroon,
  },
  ivoryContainer: {
    flex: 1,
    backgroundColor: BRAND.ivory,
  },
  // Splash
  splashContainer: {
    flex: 1,
    backgroundColor: BRAND.deepMaroon,
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
  },
  splashTop: {
    width: '100%',
    alignItems: 'flex-end',
  },
  skipPill: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255,215,0,0.45)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  skipPillText: {
    color: BRAND.gold,
    fontSize: 12,
    fontWeight: '700',
  },
  splashCenter: {
    alignItems: 'center',
  },
  splashLogoOuter: {
    width: 100,
    height: 100,
    borderRadius: 28,
    backgroundColor: BRAND.gold,
    padding: 4,
    marginBottom: 16,
  },
  splashLogoInner: {
    flex: 1,
    borderRadius: 24,
    backgroundColor: BRAND.deepMaroon,
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: BRAND.gold,
  },
  splashSub: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 3,
    color: '#FDE68A',
    marginTop: 4,
  },
  splashTagline: {
    fontSize: 12,
    color: 'rgba(254,243,199,0.85)',
    textAlign: 'center',
    marginTop: 10,
  },
  splashProgressWrap: {
    width: '70%',
    alignItems: 'center',
    gap: 8,
    paddingBottom: 16,
  },
  splashProgressTrack: {
    width: '100%',
    height: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.15)',
    overflow: 'hidden',
  },
  splashProgressFill: {
    height: '100%',
    backgroundColor: BRAND.gold,
    borderRadius: 999,
  },
  splashLoading: {
    fontSize: 11,
    color: 'rgba(254,243,199,0.8)',
    fontWeight: '600',
  },
  // Auth
  authHeader: {
    backgroundColor: BRAND.deepMaroon,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 24,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    borderBottomWidth: 2,
    borderBottomColor: BRAND.warmGold,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },
  authHeaderTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  authBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  miniLogoOuter: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: BRAND.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  authBrandText: {
    color: BRAND.gold,
    fontSize: 12,
    fontWeight: '900',
  },
  langPillBtn: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1,
    borderColor: BRAND.gold,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  langPillText: {
    color: BRAND.gold,
    fontSize: 10,
    fontWeight: '800',
  },
  authTitle: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '800',
  },
  authSub: {
    color: 'rgba(254,243,199,0.85)',
    fontSize: 12,
    marginTop: 2,
  },
  authBody: {
    flexGrow: 1,
    justifyContent: 'space-between',
    padding: 20,
    paddingBottom: 24,
    gap: 16,
  },
  authCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: BRAND.warmGold,
    gap: 14,
    shadowColor: '#6B1218',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  badgeGold: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,215,0,0.25)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeGoldText: {
    color: BRAND.maroon,
    fontSize: 10,
    fontWeight: '800',
  },
  cardHeading: {
    fontSize: 16,
    fontWeight: '800',
    color: BRAND.deepMaroon,
  },
  cardSub: {
    fontSize: 12,
    color: 'rgba(107,18,24,0.7)',
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: BRAND.deepMaroon,
  },
  phoneInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(107,18,24,0.22)',
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  countryCode: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRightWidth: 1,
    borderRightColor: 'rgba(107,18,24,0.12)',
  },
  countryCodeText: {
    fontWeight: '800',
    color: BRAND.deepMaroon,
    fontSize: 14,
  },
  phoneInput: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontWeight: '700',
    color: BRAND.deepMaroon,
  },
  textField: {
    borderWidth: 2,
    borderColor: 'rgba(107,18,24,0.2)',
    borderRadius: 14,
    backgroundColor: BRAND.ivory,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    fontWeight: '700',
    color: BRAND.deepMaroon,
  },
  errorText: {
    color: '#DC2626',
    fontSize: 11,
    fontWeight: '700',
  },
  goldCta: {
    backgroundColor: BRAND.gold,
    borderWidth: 1.5,
    borderColor: BRAND.maroon,
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#F4C430',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
  },
  goldCtaText: {
    color: BRAND.deepMaroon,
    fontSize: 14,
    fontWeight: '800',
  },
  maroonCta: {
    backgroundColor: BRAND.maroon,
    borderWidth: 1.5,
    borderColor: BRAND.warmGold,
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
  },
  maroonCtaText: {
    color: BRAND.gold,
    fontSize: 14,
    fontWeight: '800',
  },
  switchAuthDivider: {
    height: 1,
    backgroundColor: 'rgba(107,18,24,0.1)',
    marginTop: 4,
  },
  switchAuthRow: {
    alignItems: 'center',
    paddingTop: 2,
  },
  switchAuthText: {
    fontSize: 12,
    color: 'rgba(107,18,24,0.7)',
  },
  switchAuthLink: {
    color: BRAND.maroon,
    fontWeight: '800',
    textDecorationLine: 'underline',
  },
  otpTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backChip: {
    backgroundColor: 'rgba(128,0,0,0.1)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  backChipText: {
    color: BRAND.maroon,
    fontSize: 11,
    fontWeight: '800',
  },
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  otpBox: {
    flex: 1,
    height: 52,
    borderWidth: 2,
    borderColor: 'rgba(107,18,24,0.25)',
    borderRadius: 14,
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '900',
    color: BRAND.deepMaroon,
    backgroundColor: BRAND.ivory,
  },
  autoFillBtn: {
    alignSelf: 'flex-end',
    backgroundColor: 'rgba(255,215,0,0.35)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  autoFillText: {
    fontSize: 11,
    fontWeight: '700',
    color: BRAND.deepMaroon,
  },
  securityFooterText: {
    textAlign: 'center',
    fontSize: 10.5,
    fontWeight: '600',
    color: 'rgba(107,18,24,0.55)',
    paddingTop: 12,
  },
  // Home
  homeHeader: {
    backgroundColor: BRAND.maroon,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 12,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    borderBottomWidth: 1,
    borderBottomColor: BRAND.warmGold,
    gap: 10,
  },
  homeHeaderTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  userLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  avatarOuter: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: BRAND.gold,
    padding: 2,
  },
  avatarInner: {
    flex: 1,
    borderRadius: 9,
    backgroundColor: BRAND.deepMaroon,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    color: BRAND.gold,
    fontWeight: '800',
    fontSize: 13,
  },
  greetingText: {
    color: BRAND.gold,
    fontSize: 13,
    fontWeight: '800',
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 1,
  },
  addressText: {
    color: 'rgba(254,243,199,0.85)',
    fontSize: 10,
  },
  cartIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: BRAND.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: BRAND.maroon,
    borderWidth: 1,
    borderColor: BRAND.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBadgeText: {
    color: BRAND.gold,
    fontSize: 9,
    fontWeight: '800',
  },
  searchBarBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: BRAND.warmGold,
    gap: 6,
  },
  searchBarPrefix: {
    fontSize: 11,
    color: 'rgba(107,18,24,0.55)',
    fontWeight: '600',
  },
  searchBarTerm: {
    fontSize: 11,
    color: BRAND.maroon,
    fontWeight: '800',
  },
  homeScrollBody: {
    padding: 14,
    paddingBottom: 110,
    gap: 16,
  },
  promoBanner: {
    backgroundColor: BRAND.deepMaroon,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: BRAND.warmGold,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  promoPill: {
    alignSelf: 'flex-start',
    backgroundColor: BRAND.gold,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  promoPillText: {
    color: BRAND.deepMaroon,
    fontSize: 9,
    fontWeight: '900',
  },
  promoTitle: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
    marginTop: 5,
  },
  promoSub: {
    color: 'rgba(254,243,199,0.9)',
    fontSize: 10,
    marginTop: 2,
  },
  promoEmojiBox: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: BRAND.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: BRAND.deepMaroon,
  },
  sectionSub: {
    fontSize: 10,
    color: 'rgba(107,18,24,0.65)',
  },
  seeAllBadge: {
    backgroundColor: 'rgba(255,215,0,0.28)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  seeAllText: {
    color: BRAND.maroon,
    fontSize: 10,
    fontWeight: '700',
  },
  horizontalRow: {
    gap: 10,
    paddingRight: 8,
  },
  productCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 8,
    borderWidth: 1,
    borderColor: 'rgba(244,196,48,0.6)',
    justifyContent: 'space-between',
  },
  productCardRow: {
    width: 122,
  },
  productCardGrid: {
    width: '31.5%',
  },
  tagBadge: {
    position: 'absolute',
    top: 6,
    left: 6,
    zIndex: 2,
    backgroundColor: BRAND.maroon,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  tagBadgeText: {
    color: BRAND.gold,
    fontSize: 8,
    fontWeight: '800',
  },
  productEmojiBox: {
    height: 56,
    borderRadius: 10,
    backgroundColor: BRAND.ivory,
    borderWidth: 1,
    borderColor: 'rgba(107,18,24,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  productTitle: {
    fontSize: 10.5,
    fontWeight: '800',
    color: BRAND.deepMaroon,
    minHeight: 28,
  },
  productWeight: {
    fontSize: 9.5,
    color: 'rgba(107,18,24,0.6)',
    marginTop: 2,
  },
  productBottom: {
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(107,18,24,0.1)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 3,
  },
  priceText: {
    fontSize: 11.5,
    fontWeight: '900',
    color: BRAND.maroon,
  },
  mrpText: {
    fontSize: 8.5,
    color: '#9CA3AF',
    textDecorationLine: 'line-through',
  },
  addBtn: {
    backgroundColor: BRAND.gold,
    borderWidth: 1,
    borderColor: BRAND.maroon,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  addBtnText: {
    fontSize: 9,
    fontWeight: '900',
    color: BRAND.deepMaroon,
  },
  stepperBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: BRAND.maroon,
    borderRadius: 6,
    paddingHorizontal: 4,
    paddingVertical: 2,
    gap: 5,
  },
  stepperBtn: {
    paddingHorizontal: 2,
  },
  stepperText: {
    color: BRAND.gold,
    fontSize: 10,
    fontWeight: '800',
  },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 8,
  },
  catItem: {
    width: '22.5%',
    alignItems: 'center',
  },
  catIconBox: {
    width: '100%',
    height: 54,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(244,196,48,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  catLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    color: BRAND.deepMaroon,
    marginTop: 4,
    textAlign: 'center',
  },
  // Floating Dock + Anachi AI
  dockWrap: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
  },
  dockBar: {
    height: 62,
    backgroundColor: BRAND.deepMaroon,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: BRAND.gold,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  dockTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  dockIconPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  dockIconPillActive: {
    backgroundColor: 'rgba(255,215,0,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255,215,0,0.4)',
  },
  dockLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: 'rgba(254,243,199,0.75)',
  },
  dockLabelActive: {
    color: BRAND.gold,
    fontWeight: '800',
  },
  dockCenterSlot: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 5,
  },
  anachiLabelBadge: {
    backgroundColor: BRAND.gold,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  anachiLabelText: {
    color: BRAND.deepMaroon,
    fontSize: 8.5,
    fontWeight: '900',
  },
  anachiOrbWrap: {
    position: 'absolute',
    top: -48,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  anachiPromptPill: {
    backgroundColor: BRAND.gold,
    borderWidth: 1,
    borderColor: BRAND.maroon,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 999,
    marginBottom: 8,
  },
  anachiPromptText: {
    color: BRAND.deepMaroon,
    fontSize: 9.5,
    fontWeight: '900',
  },
  anachiDiamond: {
    width: 56,
    height: 56,
    borderRadius: 20,
    backgroundColor: BRAND.gold,
    padding: 3,
    transform: [{ rotate: '45deg' }],
    elevation: 8,
  },
  anachiDiamondInner: {
    flex: 1,
    borderRadius: 17,
    backgroundColor: BRAND.maroon,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Search Screen
  searchHeader: {
    backgroundColor: BRAND.maroon,
    padding: 14,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
    borderBottomWidth: 1,
    borderBottomColor: BRAND.warmGold,
  },
  searchInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: BRAND.gold,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  backIconBtn: {
    padding: 4,
  },
  searchInputField: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '700',
    color: BRAND.deepMaroon,
    paddingVertical: 2,
  },
  clearBtn: {
    padding: 4,
  },
  searchBody: {
    padding: 14,
    paddingBottom: 32,
  },
  storyCard: {
    backgroundColor: '#FFF8E7',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: BRAND.warmGold,
    padding: 16,
    alignItems: 'center',
    gap: 6,
  },
  storyIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: BRAND.maroon,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyBadge: {
    backgroundColor: BRAND.maroon,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 999,
  },
  storyBadgeText: {
    color: BRAND.gold,
    fontSize: 9,
    fontWeight: '900',
  },
  storyTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: BRAND.deepMaroon,
    textAlign: 'center',
  },
  storySub: {
    fontSize: 11,
    color: 'rgba(107,18,24,0.75)',
    textAlign: 'center',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  trendingChip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: BRAND.warmGold,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  trendingChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: BRAND.deepMaroon,
  },
  grid3Col: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  noMatchCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: BRAND.warmGold,
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  noMatchTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: BRAND.deepMaroon,
    textAlign: 'center',
  },
  noMatchSub: {
    fontSize: 11,
    color: 'rgba(107,18,24,0.7)',
    textAlign: 'center',
  },
  // Modals
  modalBackdropCenter: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    padding: 20,
  },
  langCard: {
    backgroundColor: BRAND.ivory,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: BRAND.warmGold,
    padding: 20,
    gap: 12,
  },
  langIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: BRAND.maroon,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
  },
  langTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: BRAND.deepMaroon,
    textAlign: 'center',
  },
  langSub: {
    fontSize: 11,
    color: 'rgba(107,18,24,0.7)',
    textAlign: 'center',
    marginTop: -6,
  },
  langOption: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'rgba(107,18,24,0.2)',
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  langOptionActive: {
    borderColor: BRAND.maroon,
    backgroundColor: 'rgba(255,215,0,0.2)',
  },
  langOptionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: BRAND.deepMaroon,
  },
  langOptionSub: {
    fontSize: 10.5,
    color: 'rgba(107,18,24,0.7)',
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: BRAND.maroon,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBackdropBottom: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
    padding: 14,
  },
  drawerCard: {
    backgroundColor: BRAND.ivory,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: BRAND.warmGold,
    overflow: 'hidden',
  },
  drawerHeader: {
    backgroundColor: BRAND.maroon,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  drawerHeaderTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  drawerBody: {
    padding: 14,
    gap: 10,
  },
  orderItemBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BRAND.warmGold,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  orderItemTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: BRAND.deepMaroon,
  },
  orderItemSub: {
    fontSize: 10.5,
    color: 'rgba(107,18,24,0.7)',
    marginTop: 2,
  },
  deliveredPill: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  deliveredText: {
    color: '#166534',
    fontSize: 10,
    fontWeight: '800',
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  profileAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: BRAND.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profilePhone: {
    color: '#FDE68A',
    fontSize: 11,
  },
  profileActions: {
    flexDirection: 'row',
    gap: 10,
  },
  langSwitchBtn: {
    flex: 1,
    backgroundColor: 'rgba(255,215,0,0.3)',
    borderWidth: 1,
    borderColor: BRAND.warmGold,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  langSwitchText: {
    color: BRAND.deepMaroon,
    fontSize: 12,
    fontWeight: '800',
  },
  logoutBtn: {
    flex: 1,
    backgroundColor: 'rgba(128,0,0,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(128,0,0,0.3)',
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  logoutText: {
    color: BRAND.maroon,
    fontSize: 12,
    fontWeight: '800',
  },
  toastBanner: {
    position: 'absolute',
    bottom: 84,
    left: 16,
    right: 16,
    backgroundColor: BRAND.deepMaroon,
    borderWidth: 1,
    borderColor: BRAND.warmGold,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    elevation: 10,
  },
  toastDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: BRAND.gold,
  },
  toastText: {
    color: BRAND.gold,
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
});
