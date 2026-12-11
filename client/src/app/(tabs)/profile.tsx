import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { APP_COLORS, APP_FONT_STYLES } from '@/constants/appTheme';
import { useAuthSession } from '@/context/AuthSessionContext';
import { useUserLocation } from '@/context/LocationContext';
import { UI_TRANSLATIONS } from '@/data/nambaKadaiUiData';
import { useResponsive } from '@/utils/responsive';

export default function ProfileRoute() {
  const { rs, rf, wp } = useResponsive();
  const { session, clearSession, setLanguage } = useAuthSession();
  const [error, setError] = useState<string | null>(null);
  const lang = session?.lang ?? 'en';
  const { location } = useUserLocation();
  const t = UI_TRANSLATIONS[lang];
  const displayName =
    session?.customer?.name?.trim() || (lang === 'ta' ? 'வாடிக்கையாளர்' : 'Customer');

  const toggleLanguage = async () => {
    try {
      await setLanguage(lang === 'en' ? 'ta' : 'en');
      setError(null);
    } catch (saveError) {
      console.error('Failed to save the selected language.', saveError);
      setError(
        lang === 'ta'
          ? 'மொழி மாற்றத்தைச் சேமிக்க முடியவில்லை'
          : 'Unable to save your language preference'
      );
    }
  };

  const logout = async () => {
    try {
      await clearSession();
    } catch (logoutError) {
      console.error('Failed to sign out.', logoutError);
      setError(
        lang === 'ta'
          ? 'வெளியேற முடியவில்லை. மீண்டும் முயற்சிக்கவும்.'
          : 'Unable to log out. Please try again.'
      );
    }
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <View style={[styles.header, { paddingHorizontal: wp(5), paddingVertical: rs(16) }]}>
        <Text style={[styles.title, { fontSize: rf(19) }]}>
          {lang === 'ta' ? 'சுயவிவரம்' : 'Your profile'}
        </Text>
      </View>
      <ScrollView
        contentContainerStyle={{
          padding: wp(5),
          paddingBottom: rs(120),
          gap: rs(14),
        }}>
        <View style={[styles.identityCard, { padding: rs(18), borderRadius: rs(18) }]}>
          <View style={[styles.avatar, { width: rs(52), height: rs(52), borderRadius: rs(26) }]}>
            <Text style={[styles.avatarText, { fontSize: rf(20) }]}>
              {displayName.charAt(0)}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.name, { fontSize: rf(16) }]}>{displayName}</Text>
            <Text style={[styles.phone, { fontSize: rf(12) }]}>
              +91 {session?.phone}
            </Text>
          </View>
        </View>

        <View style={[styles.infoCard, { padding: rs(16), borderRadius: rs(16) }]}>
          <Text style={[styles.label, { fontSize: rf(11) }]}>
            {t.savedAddrLabel}
          </Text>
          <Text style={[styles.value, { fontSize: rf(14) }]}>
            {location?.shortAddress || t.userAddress}
          </Text>
        </View>

        <Pressable
          style={[styles.actionButton, { padding: rs(14), borderRadius: rs(14) }]}
          onPress={() => void toggleLanguage()}>
          <Text style={[styles.actionText, { fontSize: rf(13) }]}>
            {t.changeLangBtn} ({lang === 'en' ? 'தமிழ்' : 'EN'})
          </Text>
        </Pressable>

        {error && <Text style={[styles.error, { fontSize: rf(12) }]}>{error}</Text>}

        <Pressable
          style={[styles.logoutButton, { padding: rs(14), borderRadius: rs(14) }]}
          onPress={() => void logout()}>
          <Text style={[styles.logoutText, { fontSize: rf(13) }]}>
            {t.logoutBtn}
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: APP_COLORS.ivory,
  },
  header: {
    backgroundColor: APP_COLORS.deepMaroon,
  },
  title: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.gold,
  },
  identityCard: {
    backgroundColor: APP_COLORS.deepMaroon,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    backgroundColor: APP_COLORS.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
  },
  name: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.white,
  },
  phone: {
    ...APP_FONT_STYLES.body,
    color: APP_COLORS.amberSoft,
    marginTop: 4,
  },
  infoCard: {
    backgroundColor: APP_COLORS.white,
    borderWidth: 1,
    borderColor: APP_COLORS.goldBorder,
  },
  label: {
    ...APP_FONT_STYLES.caption,
    color: APP_COLORS.textMuted,
  },
  value: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
    marginTop: 5,
  },
  actionButton: {
    backgroundColor: APP_COLORS.gold,
    alignItems: 'center',
  },
  actionText: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
  },
  error: {
    ...APP_FONT_STYLES.body,
    color: APP_COLORS.error,
    textAlign: 'center',
  },
  logoutButton: {
    backgroundColor: APP_COLORS.white,
    borderWidth: 1,
    borderColor: APP_COLORS.maroonBorder,
    alignItems: 'center',
  },
  logoutText: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.maroon,
  },
});
