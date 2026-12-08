import React, { useEffect, useState } from 'react';
import {
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  MessageSquare,
  ShoppingBag,
  User,
  UserCircle,
  Wallet,
} from 'lucide-react-native';

import { APP_COLORS, APP_FONT_STYLES } from '@/constants/appTheme';
import { AppLang } from '@/data/nambaKadaiUiData';
import { useResponsive } from '@/utils/responsive';

interface ProfileScreenViewProps {
  lang?: AppLang;
  userName?: string;
  phone?: string;
  onBack: () => void;
  onLogout?: () => void;
  onPressOrders?: () => void;
}

export function ProfileScreenView({
  lang = 'en',
  userName,
  phone,
  onBack,
  onLogout,
  onPressOrders,
}: ProfileScreenViewProps) {
  const { rs, rf, wp } = useResponsive();
  const [infoBanner, setInfoBanner] = useState<string | null>(null);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [onBack]);

  const displayName =
    userName?.trim() || (lang === 'ta' ? 'முகேஷ்' : 'Mukesh');
  const displayPhone = phone?.trim()
    ? `+91 ${phone.replace(/^\+91\s*/, '')}`
    : '+91 9876543210';

  const showNotice = (msg: string) => {
    setInfoBanner(msg);
  };

  const menuItems = [
    {
      id: 'orders',
      label: lang === 'ta' ? 'எனது ஆர்டர்கள்' : 'Orders',
      icon: ShoppingBag,
      onPress: () =>
        onPressOrders
          ? onPressOrders()
          : showNotice(
              lang === 'ta'
                ? 'சமீபத்திய ஆர்டர் #NK1042 • வழங்கப்பட்டது'
                : 'Recent Order #NK1042 • Delivered'
            ),
    },
    {
      id: 'support',
      label: lang === 'ta' ? 'வாடிக்கையாளர் உதவி' : 'Customer Support',
      icon: MessageSquare,
      onPress: () =>
        showNotice(
          lang === 'ta'
            ? 'உதவி எண்: +91 98765 43210 (காலை 7 – இரவு 10)'
            : 'Support Desk: +91 98765 43210 (7 AM – 10 PM)'
        ),
    },
    {
      id: 'addresses',
      label: lang === 'ta' ? 'சேமிக்கப்பட்ட முகவரிகள்' : 'Saved Addresses',
      icon: MapPin,
      onPress: () =>
        showNotice(
          lang === 'ta'
            ? 'வீடு: பெருங்குடி, சென்னை - 600096'
            : 'Home: Perungudi, Chennai - 600096'
        ),
    },
    {
      id: 'profile',
      label: lang === 'ta' ? 'சுயவிவரம்' : 'Profile',
      icon: UserCircle,
      onPress: () =>
        showNotice(`${displayName} • ${displayPhone}`),
    },
  ];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.container}>
        {/* Top Bar */}
        <View style={[styles.topBar, { paddingHorizontal: wp(4), paddingVertical: rs(12) }]}>
          <Pressable
            style={styles.backBtn}
            onPress={onBack}
            hitSlop={8}
            accessibilityLabel="Back">
            <ChevronLeft size={rs(22)} color={APP_COLORS.deepMaroon} />
          </Pressable>
          <Text style={[styles.topTitle, { fontSize: rf(17) }]}>
            {lang === 'ta' ? 'அமைப்புகள்' : 'Settings'}
          </Text>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: wp(4.5),
            paddingTop: rs(16),
            paddingBottom: rs(36),
            gap: rs(18),
          }}>
          {/* User Header */}
          <View style={[styles.userRow, { gap: rs(14) }]}>
            <View
              style={[
                styles.avatarCircle,
                { width: rs(56), height: rs(56), borderRadius: rs(28) },
              ]}>
              <User size={rs(28)} color={APP_COLORS.deepMaroon} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.userName, { fontSize: rf(19) }]}>
                {displayName}
              </Text>
              <Text style={[styles.userPhone, { fontSize: rf(13.5), marginTop: rs(2) }]}>
                {displayPhone}
              </Text>
            </View>
          </View>

          {/* Anachi Cash & Gift Card */}
          <View style={[styles.walletCard, { borderRadius: rs(16), padding: rs(14), gap: rs(12) }]}>
            <Pressable
              style={styles.walletTopRow}
              onPress={() =>
                showNotice(
                  lang === 'ta'
                    ? 'அண்ணாச்சி கேஷ் இருப்பு: ₹0'
                    : 'Anachi Cash Balance: ₹0'
                )
              }>
              <View style={[styles.walletIconBox, { width: rs(28), height: rs(28), borderRadius: rs(8) }]}>
                <Wallet size={rs(16)} color="#FFFDF7" />
              </View>
              <Text style={[styles.walletTitle, { fontSize: rf(14) }]}>
                {lang === 'ta'
                  ? 'அண்ணாச்சி கேஷ் & கிப்ட் கார்டு'
                  : 'Anachi Cash & Gift Card'}
              </Text>
              <ChevronRight size={rs(18)} color={APP_COLORS.deepMaroon} />
            </Pressable>

            <View style={styles.dashedLine} />

            <View style={styles.walletBottomRow}>
              <Text style={[styles.balanceText, { fontSize: rf(13) }]}>
                {lang === 'ta' ? 'இருப்பு: ' : 'Available Balance: '}
                <Text style={styles.balanceAmount}>₹0</Text>
              </Text>

              <Pressable
                style={({ pressed }) => [
                  styles.addBalanceBtn,
                  { paddingHorizontal: rs(14), paddingVertical: rs(9), borderRadius: rs(10) },
                  pressed && { opacity: 0.85 },
                ]}
                onPress={() =>
                  showNotice(
                    lang === 'ta'
                      ? 'விரைவில் வாலட் சேவை இணைக்கப்படும்!'
                      : 'Wallet top-up will be available soon!'
                  )
                }>
                <Text style={[styles.addBalanceText, { fontSize: rf(12.5) }]}>
                  {lang === 'ta' ? 'சேர்க்கவும்' : 'Add Balance'}
                </Text>
              </Pressable>
            </View>
          </View>

          {Boolean(infoBanner) && (
            <View style={[styles.noticePill, { borderRadius: rs(12), padding: rs(12) }]}>
              <Text style={[styles.noticeText, { fontSize: rf(12.5) }]}>
                {infoBanner}
              </Text>
            </View>
          )}

          {/* Menu List */}
          <View style={styles.menuList}>
            {menuItems.map((item) => {
              const Icon = item.icon;
              return (
                <Pressable
                  key={item.id}
                  style={({ pressed }) => [
                    styles.menuRow,
                    { paddingVertical: rs(15) },
                    pressed && { opacity: 0.7 },
                  ]}
                  onPress={item.onPress}>
                  <Icon size={rs(20)} color={APP_COLORS.deepMaroon} />
                  <Text style={[styles.menuLabel, { fontSize: rf(14.5) }]}>
                    {item.label}
                  </Text>
                  <ChevronRight size={rs(18)} color={APP_COLORS.deepMaroon} />
                </Pressable>
              );
            })}
          </View>

          {/* Log Out Button + Brand Watermark */}
          <View style={[styles.footerSection, { marginTop: rs(12), gap: rs(18) }]}>
            <Pressable
              style={({ pressed }) => [
                styles.logoutBtn,
                { paddingHorizontal: rs(28), paddingVertical: rs(11), borderRadius: rs(12) },
                pressed && { opacity: 0.75 },
              ]}
              onPress={onLogout ?? onBack}>
              <Text style={[styles.logoutText, { fontSize: rf(14.5) }]}>
                {lang === 'ta' ? 'வெளியேறு' : 'Log Out'}
              </Text>
            </Pressable>

            <Text style={[styles.watermark, { fontSize: rf(22) }]}>
              anachi kadai
            </Text>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: APP_COLORS.white,
  },
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    backgroundColor: '#FFFFFF',
  },
  backBtn: {
    padding: 4,
  },
  topTitle: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarCircle: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1.5,
    borderColor: '#FACC15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  userName: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
  },
  userPhone: {
    color: '#64748B',
    fontWeight: '600',
  },
  walletCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  walletTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  walletIconBox: {
    backgroundColor: APP_COLORS.deepMaroon,
    alignItems: 'center',
    justifyContent: 'center',
  },
  walletTitle: {
    flex: 1,
    color: APP_COLORS.deepMaroon,
    fontWeight: '800',
  },
  dashedLine: {
    borderBottomWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
  },
  walletBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  balanceText: {
    color: '#64748B',
    fontWeight: '600',
  },
  balanceAmount: {
    color: APP_COLORS.deepMaroon,
    fontWeight: '900',
  },
  addBalanceBtn: {
    backgroundColor: '#0F172A',
  },
  addBalanceText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  noticePill: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: 'rgba(107, 18, 24, 0.15)',
  },
  noticeText: {
    color: APP_COLORS.deepMaroon,
    fontWeight: '700',
    textAlign: 'center',
  },
  menuList: {
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  menuLabel: {
    flex: 1,
    color: '#1E293B',
    fontWeight: '600',
  },
  footerSection: {
    alignItems: 'center',
  },
  logoutBtn: {
    borderWidth: 1.5,
    borderColor: 'rgba(220, 38, 38, 0.35)',
    backgroundColor: '#FFFFFF',
  },
  logoutText: {
    color: '#DC2626',
    fontWeight: '800',
  },
  watermark: {
    color: '#CBD5E1',
    fontWeight: '900',
    letterSpacing: 0.5,
  },
});
