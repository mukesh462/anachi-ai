import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, Mic, X } from 'lucide-react-native';

import { FloatingCartBar } from '@/components/cart/FloatingCartBar';
import { ImageWithSkeleton } from '@/components/ui/ImageWithSkeleton';
import {
  APP_COLORS,
  APP_FONT_STYLES,
  APP_RADII,
} from '@/constants/appTheme';
import {
  AppLang,
  UI_TRANSLATIONS,
  UiProduct,
} from '@/data/nambaKadaiUiData';
import { useStore } from '@/context/StoreContext';
import { ProductDetailScreenView } from '@/screens/ProductDetailScreenView';
import { SearchResultsScreenView } from '@/screens/SearchResultsScreenView';
import { catalogApi, mapApiProductToUiProduct as mapCatalogApiProduct } from '@/services/apiClient';
import { mapApiProductToUiProduct } from '@/utils/catalogMapper';
import { useResponsive } from '@/utils/responsive';

interface SearchScreenViewProps {
  lang?: AppLang;
  cart: Record<string, number>;
  onUpdateQty: (productId: string, delta: number) => void;
  onOpenCart?: () => void;
  onBack: () => void;
  onAskAnachiAi?: () => void;
}

function HighlightedText({
  text,
  query,
}: {
  text: string;
  query: string;
}) {
  if (!query.trim()) {
    return <Text style={styles.suggestionText}>{text}</Text>;
  }

  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'));

  return (
    <Text style={styles.suggestionText} numberOfLines={1}>
      {parts.map((part, idx) =>
        part.toLowerCase() === query.toLowerCase() ? (
          <Text key={idx} style={styles.suggestionMatch}>
            {part}
          </Text>
        ) : (
          <Text key={idx}>{part}</Text>
        )
      )}
    </Text>
  );
}

export function SearchScreenView({
  lang = 'en',
  cart,
  onUpdateQty,
  onOpenCart,
  onBack,
  onAskAnachiAi,
}: SearchScreenViewProps) {
  const { rs, rf, wp } = useResponsive();
  const [query, setQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<UiProduct | null>(null);

  const t = UI_TRANSLATIONS[lang];

  const trendingChips = useMemo(
    () =>
      lang === 'ta'
        ? ['பால்', 'பிரியாணி அரிசி', 'மசாலா', 'நெய்', 'தக்காளி', 'தயிர்']
        : ['Milk', 'Briyani Rice', 'Masala', 'Ghee', 'Tomato', 'Curd'],
    [lang]
  );

  const { uiProducts: allProducts } = useStore();

  const [popularPicks, setPopularPicks] = useState<UiProduct[]>(() =>
    allProducts.slice(0, 6)
  );
  const [matches, setMatches] = useState<UiProduct[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    if (submittedQuery !== null || selectedProduct) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [onBack, selectedProduct, submittedQuery]);

  useEffect(() => {
    let active = true;
    catalogApi
      .listProducts({ inStock: true, limit: 6 })
      .then((res) => {
        if (!active) return;
        if (res.products.length > 0) {
          setPopularPicks(res.products.map(mapCatalogApiProduct));
        }
      })
      .catch(() => {
        if (active) setPopularPicks(allProducts.slice(0, 6));
      });
    return () => {
      active = false;
    };
  }, [allProducts]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setMatches([]);
      setIsSearching(false);
      return;
    }

    let active = true;
    setIsSearching(true);
    const timer = setTimeout(() => {
      catalogApi
        .listProducts({ search: trimmed, limit: 8 })
        .then((res) => {
          if (!active) return;
          setMatches(res.products.map(mapCatalogApiProduct));
        })
        .catch(() => {
          if (!active) return;
          const lowerQ = trimmed.toLowerCase();
          setMatches(
            allProducts.filter(
              (p) =>
                p.ta.toLowerCase().includes(lowerQ) ||
                p.en.toLowerCase().includes(lowerQ) ||
                (p.brand && p.brand.toLowerCase().includes(lowerQ)) ||
                (p.categorySlug && p.categorySlug.toLowerCase().includes(lowerQ))
            )
          );
        })
        .finally(() => {
          if (active) setIsSearching(false);
        });
    }, 220);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [allProducts, query]);

  const renderGridCard = (item: UiProduct) => {
    const qty = cart[item.id] || 0;
    const name = lang === 'ta' ? item.ta : item.en;
    const weight = lang === 'ta' ? item.weightTa : item.weightEn;

    return (
      <Pressable
        key={item.id}
        style={[styles.gridCard, { borderRadius: rs(14), padding: rs(8) }]}
        onPress={() => setSelectedProduct(item)}>
        <View
          style={[
            styles.gridEmojiBox,
            { height: rs(50), borderRadius: rs(10), marginBottom: rs(6), overflow: 'hidden' },
          ]}>
          <ImageWithSkeleton
            uri={item.imageUrl}
            fallbackEmoji={item.emoji}
            emojiSize={rf(24)}
            style={{ width: '100%', height: '100%' }}
          />
        </View>

        <Text
          style={[styles.gridTitle, { fontSize: rf(10), minHeight: rs(26) }]}
          numberOfLines={2}>
          {name}
        </Text>
        <Text style={[styles.gridWeight, { fontSize: rf(9) }]}>{weight}</Text>

        <View style={[styles.gridPriceRow, { marginTop: rs(6) }]}>
          <Text style={[styles.gridPrice, { fontSize: rf(11) }]}>
            ₹{item.price}
          </Text>
          <Text style={[styles.gridMrp, { fontSize: rf(8.5) }]}>
            ₹{item.mrp}
          </Text>
        </View>

        {qty === 0 ? (
          <Pressable
            style={[
              styles.gridAddBtn,
              { paddingVertical: rs(5), borderRadius: rs(8), marginTop: rs(6) },
            ]}
            onPress={(e) => {
              e.stopPropagation();
              onUpdateQty(item.id, 1);
            }}>
            <Text style={[styles.gridAddText, { fontSize: rf(9.5) }]}>
              {lang === 'ta' ? '+ சேர்' : '+ ADD'}
            </Text>
          </Pressable>
        ) : (
          <View
            style={[
              styles.gridStepper,
              { paddingVertical: rs(4), borderRadius: rs(8), marginTop: rs(6) },
            ]}>
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onUpdateQty(item.id, -1);
              }}>
              <Text style={[styles.gridStepperText, { fontSize: rf(11) }]}>
                -
              </Text>
            </Pressable>
            <Text style={[styles.gridStepperText, { fontSize: rf(10.5) }]}>
              {qty}
            </Text>
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onUpdateQty(item.id, 1);
              }}>
              <Text style={[styles.gridStepperText, { fontSize: rf(11) }]}>
                +
              </Text>
            </Pressable>
          </View>
        )}
      </Pressable>
    );
  };

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.container}>
        {/* Top Maroon Header with Search Input */}
        <View
          style={[
            styles.header,
            {
              paddingHorizontal: wp(4),
              paddingTop: rs(10),
              paddingBottom: rs(14),
              borderBottomLeftRadius: rs(22),
              borderBottomRightRadius: rs(22),
            },
          ]}>
          <View
            style={[
              styles.searchBox,
              {
                borderRadius: rs(14),
                paddingHorizontal: rs(10),
                paddingVertical: rs(6),
              },
            ]}>
            <Pressable style={styles.backBtn} onPress={onBack}>
              <ChevronLeft size={rs(20)} color={APP_COLORS.maroon} />
            </Pressable>

            <TextInput
              style={[styles.input, { fontSize: rf(13) }]}
              placeholder={t.searchInputPlaceholder}
              placeholderTextColor="rgba(107, 18, 24, 0.45)"
              value={query}
              onChangeText={setQuery}
              returnKeyType="search"
              onSubmitEditing={() => {
                if (query.trim()) setSubmittedQuery(query.trim());
              }}
              autoFocus
            />

            {query.length > 0 && (
              <Pressable
                style={styles.clearBtn}
                onPress={() => setQuery('')}>
                <X size={rs(13)} color={APP_COLORS.maroon} />
              </Pressable>
            )}
          </View>
        </View>

        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: wp(4),
            paddingTop: rs(14),
            paddingBottom: rs(32),
            gap: rs(16),
          }}>
          {query.trim().length === 0 ? (
            <>
              {/* Kitchen Magic Story Card */}
              <View
                style={[
                  styles.storyCard,
                  { borderRadius: rs(18), padding: rs(18), gap: rs(8) },
                ]}>
                <View
                  style={[
                    styles.storyIcon,
                    { width: rs(46), height: rs(46), borderRadius: rs(14) },
                  ]}>
                  <Text style={{ fontSize: rf(22) }}>🧺</Text>
                </View>

                <View
                  style={[
                    styles.storyBadge,
                    { paddingHorizontal: rs(12), paddingVertical: rs(3) },
                  ]}>
                  <Text style={[styles.storyBadgeText, { fontSize: rf(9) }]}>
                    {t.searchEmptyBadge}
                  </Text>
                </View>

                <Text style={[styles.storyTitle, { fontSize: rf(13.5) }]}>
                  {t.searchEmptyTitle}
                </Text>
                <Text style={[styles.storySub, { fontSize: rf(11) }]}>
                  {t.searchEmptySub}
                </Text>
              </View>

              {/* Trending Searches */}
              <View style={{ gap: rs(8) }}>
                <Text style={[styles.sectionTitle, { fontSize: rf(12.5) }]}>
                  ⚡ {t.trendingSearchTitle}
                </Text>
                <View style={[styles.chipsWrap, { gap: rs(8) }]}>
                  {trendingChips.map((word) => (
                    <Pressable
                      key={word}
                      style={[
                        styles.chip,
                        { paddingHorizontal: rs(11), paddingVertical: rs(6) },
                      ]}
                      onPress={() => setQuery(word)}>
                      <Text style={[styles.chipText, { fontSize: rf(11) }]}>
                        ↗ {word}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              {/* Popular Picks 3-Column Grid */}
              <View style={{ gap: rs(10) }}>
                <Text style={[styles.sectionTitle, { fontSize: rf(12.5) }]}>
                  {t.popularPicksTitle}
                </Text>
                <View style={styles.gridWrap}>
                  {popularPicks.map(renderGridCard)}
                </View>
              </View>
            </>
          ) : isSearching && matches.length === 0 ? (
            <View
              style={[
                styles.suggestionsCard,
                {
                  borderRadius: rs(18),
                  paddingVertical: rs(20),
                  paddingHorizontal: rs(14),
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: rs(10),
                },
              ]}>
              <ActivityIndicator size="small" color={APP_COLORS.maroon} />
              <Text style={[styles.suggestionText, { fontSize: rf(12.5) }]}>
                {lang === 'ta' ? 'தேடுகிறது...' : 'Searching...'}
              </Text>
            </View>
          ) : matches.length > 0 ? (
            /* Live Suggestions List Only (No "Showing results" grid) */
            <View style={[styles.suggestionsCard, { borderRadius: rs(18) }]}>
              {matches.slice(0, 6).map((item, idx) => {
                const name = lang === 'ta' ? item.ta : item.en;
                return (
                  <Pressable
                    key={item.id}
                    style={[
                      styles.suggestionRow,
                      { paddingHorizontal: rs(14), paddingVertical: rs(11) },
                      idx < Math.min(matches.length, 6) - 1 &&
                        styles.suggestionDivider,
                    ]}
                    onPress={() => {
                      setQuery(name);
                      setSubmittedQuery(name);
                    }}>
                    <View
                      style={[
                        styles.suggestionEmojiBox,
                        {
                          width: rs(32),
                          height: rs(32),
                          borderRadius: rs(9),
                          overflow: 'hidden',
                        },
                      ]}>
                      <ImageWithSkeleton
                        uri={item.imageUrl}
                        fallbackEmoji={item.emoji}
                        emojiSize={rf(17)}
                        style={{ width: '100%', height: '100%' }}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <HighlightedText text={name} query={query.trim()} />
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ) : (
            /* No Match Fallback */
            <View
              style={[
                styles.noMatchCard,
                { borderRadius: rs(18), padding: rs(22), gap: rs(8) },
              ]}>
              <Text style={{ fontSize: rf(30) }}>🧐</Text>
              <Text style={[styles.noMatchTitle, { fontSize: rf(13.5) }]}>
                {t.noMatchTitle}
              </Text>
              <Text style={[styles.noMatchSub, { fontSize: rf(11.5) }]}>
                {t.noMatchSub}
              </Text>
              <Pressable
                style={[
                  styles.askAiCardBtn,
                  {
                    borderRadius: rs(18),
                    padding: rs(12),
                    gap: rs(12),
                    marginTop: rs(6),
                  },
                ]}
                onPress={onAskAnachiAi}>
                <View style={styles.askAiGlow} />
                <View
                  style={[
                    styles.askAiLogoRing,
                    { width: rs(46), height: rs(46), borderRadius: rs(23) },
                  ]}>
                  <Image
                    source={require('@/assets/images/anachi-mark-foreground.png')}
                    style={styles.askAiLogoImg}
                    resizeMode="cover"
                  />
                </View>

                <View style={{ flex: 1, gap: rs(2) }}>
                  <View style={styles.askAiPill}>
                    <Text style={[styles.askAiPillText, { fontSize: rf(8.5) }]}>
                      ✨ ANACHI AI VOICE
                    </Text>
                  </View>
                  <Text style={[styles.askAiTitle, { fontSize: rf(13.5) }]}>
                    {lang === 'ta' ? 'அண்ணாச்சி AI-யிடம் கேள்' : 'Ask Anachi AI'}
                  </Text>
                 
                </View>

                <View
                  style={[
                    styles.askAiMicCircle,
                    { width: rs(38), height: rs(38), borderRadius: rs(19) },
                  ]}>
                  <Mic size={rs(18)} color={APP_COLORS.deepMaroon} />
                </View>
              </Pressable>
            </View>
          )}
        </ScrollView>

        {onOpenCart && (
          <FloatingCartBar
            cart={cart}
            lang={lang}
            bottomOffset={rs(14)}
            onPressCart={onOpenCart}
          />
        )}
      </View>
    </SafeAreaView>

    {submittedQuery !== null && (
      <View style={styles.overlayScreen}>
        <SearchResultsScreenView
          searchQuery={submittedQuery}
          lang={lang}
          cart={cart}
          onUpdateQty={onUpdateQty}
          onOpenCart={onOpenCart}
          onBack={() => setSubmittedQuery(null)}
          onClearAndBack={() => {
            setSubmittedQuery(null);
            setQuery('');
          }}
        />
      </View>
    )}

    {selectedProduct && (
      <View style={styles.overlayScreen}>
        <ProductDetailScreenView
          product={selectedProduct}
          lang={lang}
          cart={cart}
          onUpdateQty={onUpdateQty}
          onSelectProduct={setSelectedProduct}
          onOpenSearch={() => setSelectedProduct(null)}
          onBack={() => setSelectedProduct(null)}
        />
      </View>
    )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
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
  header: {
    backgroundColor: APP_COLORS.deepMaroon,
    // borderBottomWidth: 1.5,
    borderBottomColor: APP_COLORS.warmGold,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: APP_COLORS.white,
    borderWidth: 2,
    borderColor: APP_COLORS.gold,
    gap: 6,
  },
  backBtn: {
    padding: 4,
  },
  input: {
    flex: 1,
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
    paddingVertical: 2,
  },
  clearBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(128, 0, 0, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyCard: {
    backgroundColor: '#FFF9E8',
    borderWidth: 1,
    borderColor: APP_COLORS.warmGold,
    alignItems: 'center',
  },
  storyIcon: {
    backgroundColor: APP_COLORS.maroon,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyBadge: {
    backgroundColor: APP_COLORS.maroon,
    borderRadius: APP_RADII.pill,
  },
  storyBadgeText: {
    ...APP_FONT_STYLES.badge,
    color: APP_COLORS.gold,
    letterSpacing: 0.7,
  },
  storyTitle: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
    textAlign: 'center',
  },
  storySub: {
    ...APP_FONT_STYLES.body,
    color: APP_COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 17,
  },
  sectionTitle: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  chip: {
    backgroundColor: APP_COLORS.white,
    borderWidth: 1,
    borderColor: APP_COLORS.warmGold,
    borderRadius: APP_RADII.pill,
  },
  chipText: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
  },
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  gridCard: {
    width: '31.5%',
    backgroundColor: APP_COLORS.white,
    borderWidth: 1,
    borderColor: 'rgba(244, 196, 48, 0.55)',
    justifyContent: 'space-between',
  },
  gridEmojiBox: {
    backgroundColor: APP_COLORS.ivory,
    borderWidth: 1,
    borderColor: APP_COLORS.maroonSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridTitle: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
  },
  gridWeight: {
    ...APP_FONT_STYLES.body,
    color: APP_COLORS.textMuted,
    marginTop: 2,
  },
  gridPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: APP_COLORS.maroonSubtle,
  },
  gridPrice: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.maroon,
  },
  gridMrp: {
    color: '#9CA3AF',
    textDecorationLine: 'line-through',
  },
  gridAddBtn: {
    backgroundColor: APP_COLORS.gold,
    borderWidth: 1,
    borderColor: APP_COLORS.maroon,
    alignItems: 'center',
  },
  gridAddText: {
    ...APP_FONT_STYLES.button,
    color: APP_COLORS.deepMaroon,
  },
  gridStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: APP_COLORS.maroon,
  },
  gridStepperText: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.gold,
  },
  suggestionsCard: {
    backgroundColor: APP_COLORS.white,
    borderWidth: 1,
    borderColor: 'rgba(244, 196, 48, 0.5)',
    overflow: 'hidden',
  },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  suggestionDivider: {
    borderBottomWidth: 1,
    borderBottomColor: APP_COLORS.maroonSubtle,
  },
  suggestionEmojiBox: {
    backgroundColor: APP_COLORS.ivory,
    borderWidth: 1,
    borderColor: 'rgba(244, 196, 48, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  suggestionText: {
    ...APP_FONT_STYLES.body,
    fontSize: 13,
    color: APP_COLORS.deepMaroon,
  },
  suggestionMatch: {
    fontWeight: '900',
    color: APP_COLORS.maroon,
  },
  noMatchCard: {
    backgroundColor: APP_COLORS.white,
    borderWidth: 1,
    borderColor: APP_COLORS.warmGold,
    alignItems: 'center',
  },
  noMatchTitle: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
    textAlign: 'center',
  },
  noMatchSub: {
    ...APP_FONT_STYLES.body,
    color: APP_COLORS.textMuted,
    textAlign: 'center',
  },
  askAiCardBtn: {
    width: '100%',
    backgroundColor: APP_COLORS.deepMaroon,
    borderWidth: 1.5,
    borderColor: APP_COLORS.gold,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
    shadowColor: APP_COLORS.gold,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  askAiGlow: {
    position: 'absolute',
    right: -20,
    top: -20,
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 215, 0, 0.14)',
  },
  askAiLogoRing: {
    borderWidth: 2,
    borderColor: APP_COLORS.gold,
    backgroundColor: APP_COLORS.darkMaroon,
    overflow: 'hidden',
  },
  askAiLogoImg: {
    width: '100%',
    height: '100%',
  },
  askAiPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 215, 0, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.5)',
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: 999,
  },
  askAiPillText: {
    ...APP_FONT_STYLES.badge,
    color: APP_COLORS.gold,
    letterSpacing: 0.6,
  },
  askAiTitle: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.white,
  },
  askAiSub: {
    ...APP_FONT_STYLES.body,
    color: APP_COLORS.amberSoft,
  },
  askAiMicCircle: {
    backgroundColor: APP_COLORS.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
