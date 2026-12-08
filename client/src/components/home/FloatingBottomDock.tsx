import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Grid2x2, Home, Mic, ShoppingBag, User } from 'lucide-react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import {
  APP_COLORS,
  APP_FONT_STYLES,
  APP_RADII,
} from '@/constants/appTheme';
import { AppLang, UI_TRANSLATIONS } from '@/data/nambaKadaiUiData';
import { useResponsive } from '@/utils/responsive';

interface FloatingBottomDockProps {
  lang: AppLang;
  activeTab: 'home' | 'categories' | 'orders' | 'profile';
  onPressHome: () => void;
  onPressCategories: () => void;
  onPressAnachiAi: () => void;
  onPressOrders: () => void;
  onPressProfile: () => void;
}

export function FloatingBottomDock({
  lang,
  activeTab,
  onPressHome,
  onPressCategories,
  onPressAnachiAi,
  onPressOrders,
  onPressProfile,
}: FloatingBottomDockProps) {
  const { width, rs, rf, wp } = useResponsive();
  const [promptIdx, setPromptIdx] = useState(0);
  const t = UI_TRANSLATIONS[lang];

  useEffect(() => {
    const timer = setInterval(() => {
      setPromptIdx((i) => (i + 1) % 3);
    }, 2200);
    return () => clearInterval(timer);
  }, []);

  const promptText =
    lang === 'ta'
      ? ['என்ன வேணும்?', 'கேளுங்க...', 'பொருள் சொல்லுங்க'][promptIdx]
      : ['Speak now...', 'Need items?', 'Ask me...'][promptIdx];

  const dockWidth = width - wp(6);
  const dockHeight = rs(64);
  const diamondSize = rs(56);

  return (
    <View
      style={[styles.wrap, { left: wp(3), right: wp(3), bottom: rs(10) }]}
      pointerEvents="box-none">
      {/* Sculpted Curved Maroon & Gold Pill Dock */}
      <View style={[styles.dockContainer, { height: dockHeight }]}>
        <Svg
          width={dockWidth}
          height={dockHeight}
          viewBox="0 0 350 64"
          preserveAspectRatio="none"
          style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id="dockGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#800000" />
              <Stop offset="50%" stopColor="#5E0E14" />
              <Stop offset="100%" stopColor="#3B060A" />
            </LinearGradient>
          </Defs>
          <Path
            d="M 24,0 L 114,0 C 132,0 137,38 175,38 C 213,38 218,0 236,0 L 326,0 A 24,24 0 0 1 350,24 L 350,40 A 24,24 0 0 1 326,64 L 24,64 A 24,24 0 0 1 0,40 L 0,24 A 24,24 0 0 1 24,0 Z"
            fill="url(#dockGrad)"
          />
          <Path
            d="M 24,0.8 L 114,0.8 C 132,0.8 137,38.8 175,38.8 C 213,38.8 218,0.8 236,0.8 L 326,0.8 A 23.2,23.2 0 0 1 349.2,24 L 349.2,40 A 23.2,23.2 0 0 1 326,63.2 L 24,63.2 A 23.2,23.2 0 0 1 0.8,40 L 0.8,24 A 23.2,23.2 0 0 1 24,0.8 Z"
            fill="none"
            stroke="#FFD700"
            strokeWidth={1.3}
            strokeOpacity={0.75}
          />
        </Svg>

        {/* 5-Column Tabs */}
        <View style={styles.tabsRow}>
          <Pressable style={styles.tabItem} onPress={onPressHome}>
            <View
              style={[
                styles.iconPill,
                activeTab === 'home' && styles.iconPillActive,
              ]}>
              <Home
                size={rs(15)}
                color={
                  activeTab === 'home'
                    ? APP_COLORS.gold
                    : 'rgba(254, 243, 199, 0.75)'
                }
              />
            </View>
            <Text
              style={[
                styles.tabLabel,
                { fontSize: rf(9) },
                activeTab === 'home' && styles.tabLabelActive,
              ]}>
              {t.navHome}
            </Text>
          </Pressable>

          <Pressable style={styles.tabItem} onPress={onPressCategories}>
            <View
              style={[
                styles.iconPill,
                activeTab === 'categories' && styles.iconPillActive,
              ]}>
              <Grid2x2
                size={rs(15)}
                color={
                  activeTab === 'categories'
                    ? APP_COLORS.gold
                    : 'rgba(254, 243, 199, 0.75)'
                }
              />
            </View>
            <Text
              style={[
                styles.tabLabel,
                { fontSize: rf(9) },
                activeTab === 'categories' && styles.tabLabelActive,
              ]}>
              {t.navCategories}
            </Text>
          </Pressable>

          {/* Center Anachi AI Label Slot */}
          <Pressable style={styles.centerSlot} onPress={onPressAnachiAi}>
            <View
              style={[
                styles.anachiTag,
                { paddingHorizontal: rs(8), paddingVertical: rs(2) },
              ]}>
              <Text style={[styles.anachiTagText, { fontSize: rf(8.5) }]}>
                {t.navAnachiAi}
              </Text>
            </View>
          </Pressable>

          <Pressable style={styles.tabItem} onPress={onPressOrders}>
            <View
              style={[
                styles.iconPill,
                activeTab === 'orders' && styles.iconPillActive,
              ]}>
              <ShoppingBag
                size={rs(15)}
                color={
                  activeTab === 'orders'
                    ? APP_COLORS.gold
                    : 'rgba(254, 243, 199, 0.75)'
                }
              />
              <View style={styles.ordersDot} />
            </View>
            <Text
              style={[
                styles.tabLabel,
                { fontSize: rf(9) },
                activeTab === 'orders' && styles.tabLabelActive,
              ]}>
              {t.navOrders}
            </Text>
          </Pressable>

          <Pressable style={styles.tabItem} onPress={onPressProfile}>
            <View
              style={[
                styles.iconPill,
                activeTab === 'profile' && styles.iconPillActive,
              ]}>
              <User
                size={rs(15)}
                color={
                  activeTab === 'profile'
                    ? APP_COLORS.gold
                    : 'rgba(254, 243, 199, 0.75)'
                }
              />
            </View>
            <Text
              style={[
                styles.tabLabel,
                { fontSize: rf(9) },
                activeTab === 'profile' && styles.tabLabelActive,
              ]}>
              {t.navProfile}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Elevated Hero Anachi AI Diamond Mic Orb */}
      <View
        style={[styles.orbContainer, { top: -rs(55) }]}
        pointerEvents="box-none">
        <Pressable
          style={[
            styles.promptPill,
            { paddingHorizontal: rs(11), paddingVertical: rs(3), marginBottom: rs(8) },
          ]}
          onPress={onPressAnachiAi}>
          <Text style={[styles.promptText, { fontSize: rf(9.5) }]}>
            {promptText}
          </Text>
        </Pressable>

        <Pressable
          style={[
            styles.diamondOuter,
            {
              width: diamondSize,
              height: diamondSize,
              borderRadius: rs(20),
              padding: rs(3),
            },
          ]}
          onPress={onPressAnachiAi}>
          <View style={[styles.diamondInner, { borderRadius: rs(17) }]}>
            <View style={{ transform: [{ rotate: '-45deg' }] }}>
              <Mic size={rs(23)} color={APP_COLORS.gold} />
            </View>
          </View>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
  },
  dockContainer: {
    width: '100%',
    justifyContent: 'center',
  },
  tabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: '100%',
    paddingHorizontal: 6,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  iconPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    position: 'relative',
  },
  iconPillActive: {
    backgroundColor: 'rgba(255, 215, 0, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.4)',
  },
  ordersDot: {
    position: 'absolute',
    top: 3,
    right: 7,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: APP_COLORS.gold,
  },
  tabLabel: {
    ...APP_FONT_STYLES.caption,
    color: 'rgba(254, 243, 199, 0.75)',
  },
  tabLabelActive: {
    color: APP_COLORS.gold,
    fontWeight: '800',
  },
  centerSlot: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 8,
  },
  anachiTag: {
    backgroundColor: APP_COLORS.gold,
    borderRadius: APP_RADII.pill,
  },
  anachiTagText: {
    ...APP_FONT_STYLES.badge,
    color: APP_COLORS.deepMaroon,
    letterSpacing: 0.2,
  },
  orbContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  
  },
  promptPill: {
    backgroundColor: APP_COLORS.gold,
    borderWidth: 1,
    borderColor: APP_COLORS.maroon,
    borderRadius: APP_RADII.pill,
    elevation: 5,
  },
  promptText: {
    ...APP_FONT_STYLES.badge,
    color: APP_COLORS.deepMaroon,
    letterSpacing: 0.2,
  },
  diamondOuter: {
    backgroundColor: APP_COLORS.gold,
    transform: [{ rotate: '45deg' }],
    shadowColor: APP_COLORS.maroon,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
    elevation: 10,
  },
  diamondInner: {
    flex: 1,
    backgroundColor: APP_COLORS.maroon,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
