import React, { useEffect, useState } from 'react';
import {
  BackHandler,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Globe,
  MapPin,
  MessageSquare,
  ShoppingBag,
  User,
  UserCircle,
} from 'lucide-react-native';

import { FullPageLoader } from '@/components/ui/FullPageLoader';
import { APP_COLORS, APP_FONT_STYLES } from '@/constants/appTheme';
import { useAuthSession } from '@/context/AuthSessionContext';
import { AppLang } from '@/data/nambaKadaiUiData';
import { AddressesScreenView } from '@/screens/AddressesScreenView';
import { EditProfileScreenView } from '@/screens/EditProfileScreenView';
import { CustomerOrderRecord } from '@/screens/OrderDetailsScreenView';
import { OrdersScreenView } from '@/screens/OrdersScreenView';
import { customerApi } from '@/services/apiClient';
import { useResponsive } from '@/utils/responsive';

interface ProfileScreenViewProps {
  lang?: AppLang;
  userName?: string;
  phone?: string;
  onBack: () => void;
  onLogout?: () => void;
  onPressOrders?: () => void;
  onOrderAgainItems?: (items: CustomerOrderRecord['items']) => void;
}

type ProfileSubScreen = 'settings' | 'orders' | 'addresses' | 'editProfile';

export function ProfileScreenView({
  lang = 'en',
  userName,
  phone,
  onBack,
  onLogout,
  onPressOrders,
  onOrderAgainItems,
}: ProfileScreenViewProps) {
  const { rs, rf, wp } = useResponsive();
  const { session, setLanguage, updateCustomerProfile } = useAuthSession();
  const [subScreen, setSubScreen] = useState<ProfileSubScreen>('settings');
  const [profileName, setProfileName] = useState(
    session?.customer?.name?.trim() ||
      userName?.trim() ||
      (lang === 'ta' ? 'பயனர்' : 'User')
  );
  const [profileEmail, setProfileEmail] = useState(
    session?.customer?.email || ''
  );
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [langModalVisible, setLangModalVisible] = useState(false);
  const [savingLang, setSavingLang] = useState(false);
  const [infoBanner, setInfoBanner] = useState<string | null>(null);

  useEffect(() => {
    if (!session?.token) return;
    let active = true;
    setLoadingProfile(true);
    customerApi
      .getProfile()
      .then(({ customer }) => {
        if (!active) return;
        setProfileName(
          customer.name?.trim() || (lang === 'ta' ? 'பயனர்' : 'User')
        );
        setProfileEmail(customer.email || '');
      })
      .catch(() => {
        // Keep session values if offline
      })
      .finally(() => {
        if (active) setLoadingProfile(false);
      });
    return () => {
      active = false;
    };
  }, [lang, session?.token]);

  useEffect(() => {
    if (session?.customer?.name) {
      setProfileName(session.customer.name);
    }
    if (session?.customer?.email !== undefined) {
      setProfileEmail(session.customer.email || '');
    }
  }, [session?.customer?.email, session?.customer?.name]);

  useEffect(() => {
    if (subScreen !== 'settings') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [onBack, subScreen]);

  const displayName = profileName;
  const displayPhone = phone?.trim()
    ? `+91 ${phone.replace(/^\+91\s*/, '')}`
    : '+91 9876543210';

  const showNotice = (msg: string) => {
    setInfoBanner(msg);
  };

  if (subScreen === 'orders') {
    return (
      <OrdersScreenView
        lang={lang}
        onBack={() => setSubScreen('settings')}
        onOrderAgainItems={onOrderAgainItems}
      />
    );
  }

  if (subScreen === 'addresses') {
    return (
      <AddressesScreenView
        lang={lang}
        userName={displayName}
        phone={phone}
        onBack={() => setSubScreen('settings')}
      />
    );
  }

  if (subScreen === 'editProfile') {
    return (
      <EditProfileScreenView
        lang={lang}
        initialName={displayName}
        phone={phone}
        initialEmail={profileEmail}
        onSaveProfile={(nextName, nextEmail) => {
          setProfileName(nextName);
          setProfileEmail(nextEmail);
          void updateCustomerProfile({ name: nextName, email: nextEmail }).catch(
            (err) => console.warn('Failed to sync profile update:', err)
          );
        }}
        onDeleteAccount={() => {
          void (async () => {
            if (session?.token) {
              try {
                await customerApi.deleteAccount();
              } catch (err) {
                console.warn('Failed to delete account on server:', err);
              }
            }
            setSubScreen('settings');
            onLogout?.();
          })();
        }}
        onBack={() => setSubScreen('settings')}
      />
    );
  }

  const menuItems = [
    {
      id: 'orders',
      label: lang === 'ta' ? 'எனது ஆர்டர்கள்' : 'Orders',
      icon: ShoppingBag,
      onPress: () =>
        onPressOrders ? onPressOrders() : setSubScreen('orders'),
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
      onPress: () => setSubScreen('addresses'),
    },
    {
      id: 'language',
      label: lang === 'ta' ? 'மொழி (Language)' : 'Language',
      valueLabel: lang === 'ta' ? 'தமிழ்' : 'English',
      icon: Globe,
      onPress: () => setLangModalVisible(true),
    },
    {
      id: 'profile',
      label: lang === 'ta' ? 'சுயவிவரம்' : 'Profile',
      icon: UserCircle,
      onPress: () => setSubScreen('editProfile'),
    },
  ];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.container}>
        {/* Top Bar */}
        <View style={[styles.topBar, { paddingHorizontal: wp(4), paddingVertical: rs(12) }]}>
          <Pressable
            style={[styles.backBtn, { width: rs(36), height: rs(36), borderRadius: rs(18) }]}
            onPress={onBack}
            hitSlop={8}
            accessibilityLabel="Back">
            <ChevronLeft size={rs(20)} color={APP_COLORS.white} />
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
                  {'valueLabel' in item && item.valueLabel ? (
                    <Text style={[styles.menuValueLabel, { fontSize: rf(12.5) }]}>
                      {item.valueLabel}
                    </Text>
                  ) : null}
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

        {(loadingProfile || savingLang) && (
          <FullPageLoader
            overlay
            message={
              savingLang
                ? lang === 'ta'
                  ? 'மொழி மாற்றப்படுகிறது...'
                  : 'Updating language...'
                : lang === 'ta'
                  ? 'சுயவிவரம் ஏற்றப்படுகிறது...'
                  : 'Loading profile...'
            }
          />
        )}
      </View>

      {/* Language Selector Modal */}
      <Modal
        visible={langModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setLangModalVisible(false)}>
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setLangModalVisible(false)}>
          <Pressable
            style={[
              styles.langCard,
              { width: wp(86), borderRadius: rs(20), padding: rs(18), gap: rs(12) },
            ]}
            onPress={(e) => e.stopPropagation()}>
            <Text style={[styles.langTitle, { fontSize: rf(16.5) }]}>
              {lang === 'ta' ? 'மொழியைத் தேர்ந்தெடுக்கவும்' : 'Select Language'}
            </Text>

            {(
              [
                { code: 'en' as const, label: 'English', sub: 'Default Store Language' },
                { code: 'ta' as const, label: 'தமிழ் (Tamil)', sub: 'தமிழ் இடைமுகம்' },
              ] as const
            ).map((opt) => {
              const selected = lang === opt.code;
              return (
                <Pressable
                  key={opt.code}
                  style={[
                    styles.langOption,
                    selected && styles.langOptionActive,
                    { borderRadius: rs(14), padding: rs(14) },
                  ]}
                  onPress={async () => {
                    setLangModalVisible(false);
                    if (opt.code === lang) return;
                    setSavingLang(true);
                    try {
                      await setLanguage(opt.code);
                    } finally {
                      setSavingLang(false);
                    }
                  }}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.langOptionLabel, { fontSize: rf(14.5) }]}>
                      {opt.label}
                    </Text>
                    <Text style={[styles.langOptionSub, { fontSize: rf(11.5) }]}>
                      {opt.sub}
                    </Text>
                  </View>
                  {selected && (
                    <View
                      style={[
                        styles.langCheck,
                        { width: rs(26), height: rs(26), borderRadius: rs(13) },
                      ]}>
                      <Check size={rs(15)} color="#FACC15" />
                    </View>
                  )}
                </Pressable>
              );
            })}
          </Pressable>
        </Pressable>
      </Modal>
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
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: APP_COLORS.deepMaroon,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
  },
  backBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.white,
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
    color: APP_COLORS.textMuted,
    fontWeight: '600',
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
    backgroundColor: APP_COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(107, 18, 24, 0.12)',
    paddingHorizontal: 14,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(107, 18, 24, 0.08)',
  },
  menuLabel: {
    flex: 1,
    color: APP_COLORS.deepMaroon,
    fontWeight: '700',
  },
  menuValueLabel: {
    color: APP_COLORS.textMuted,
    fontWeight: '700',
  },
  footerSection: {
    alignItems: 'center',
  },
  logoutBtn: {
    borderWidth: 1.5,
    borderColor: 'rgba(220, 38, 38, 0.35)',
    backgroundColor: APP_COLORS.white,
  },
  logoutText: {
    color: '#DC2626',
    fontWeight: '800',
  },
  watermark: {
    color: 'rgba(107, 18, 24, 0.22)',
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  langCard: {
    backgroundColor: APP_COLORS.ivory,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 215, 0, 0.5)',
  },
  langTitle: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
  },
  langOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: APP_COLORS.white,
    borderWidth: 1,
    borderColor: 'rgba(107, 18, 24, 0.14)',
  },
  langOptionActive: {
    borderWidth: 1.5,
    borderColor: APP_COLORS.deepMaroon,
    backgroundColor: '#FEF9E7',
  },
  langOptionLabel: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
  },
  langOptionSub: {
    color: APP_COLORS.textMuted,
    fontWeight: '600',
    marginTop: 2,
  },
  langCheck: {
    backgroundColor: APP_COLORS.deepMaroon,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
