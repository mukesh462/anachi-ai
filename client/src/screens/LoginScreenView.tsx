import React, { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import {
  APP_COLORS,
  APP_CONFIG,
  APP_FONT_STYLES,
  APP_RADII,
} from '@/constants/appTheme';
import { authApi, getApiErrorMessage } from '@/services/apiClient';
import { useResponsive } from '@/utils/responsive';

interface LoginScreenViewProps {
  onNext?: (mobile: string, lang: 'en' | 'ta') => void;
}

const COPY = {
  en: {
    welcome: 'Welcome! 🙏',
    subtitle: 'Sign in easily with your mobile number',
    badge: 'LOGIN',
    title: 'Enter your mobile number',
    desc: 'We will send a 4-digit OTP to verify your number',
    label: 'Mobile Number (10 Digits)',
    error: 'Please enter a valid 10-digit mobile number',
    apiError: 'Unable to send OTP. Please check your connection and try again.',
    next: 'Next  →',
    footer: '100% Secure OTP Verification • AnachiKadai',
  },
  ta: {
    welcome: 'வணக்கம்! 🙏',
    subtitle: 'மொபைல் எண் மூலம் எளிதாக உள்நுழையவும்',
    badge: 'உள்நுழைவு',
    title: 'உங்கள் மொபைல் எண்ணை உள்ளிடவும்',
    desc: 'சரிபார்ப்பிற்காக 4-இலக்க OTP குறியீடு அனுப்பப்படும்',
    label: 'மொபைல் எண் (10 இலக்கங்கள்)',
    error: 'சரியான 10 இலக்க மொபைல் எண்ணை உள்ளிடவும்',
    apiError: 'OTP அனுப்ப முடியவில்லை. உங்கள் இணைய இணைப்பைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.',
    next: 'அடுத்து  →',
    footer: '100% பாதுகாப்பான OTP சரிபார்ப்பு • AnachiKadai',
  },
} as const;

export function LoginScreenView({ onNext }: LoginScreenViewProps) {
  const { width, rs, rf, wp, hp } = useResponsive();
  const insets = useSafeAreaInsets();
  const [lang, setLang] = useState<'en' | 'ta'>('en');
  const [mobile, setMobile] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const t = COPY[lang];
  const waveContentHeight = hp(19);
  const waveHeight = waveContentHeight + insets.top;
  const avatarSize = rs(86);

  const handleNext = async () => {
    if (submitting) return;
    const digits = mobile.replace(/\D/g, '');
    if (digits.length !== 10) {
      setError(t.error);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await authApi.sendOtp(digits, lang);
      onNext?.(digits, lang);
    } catch (apiErr) {
      setError(getApiErrorMessage(apiErr, t.apiError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom', 'left', 'right']}>
      <StatusBar style="light" />
      {/* Curved Top Maroon Wave */}
      <View style={[styles.waveWrap, { height: waveHeight }]}>
        <Svg
          width={width}
          height={waveHeight}
          viewBox={`0 0 ${width} ${waveHeight}`}
          style={StyleSheet.absoluteFill}>
          <Path
            d={`M 0,0 L ${width},0 L ${width},${insets.top + waveContentHeight * 0.92} Q ${width * 0.55},${insets.top + waveContentHeight * 0.78} ${width * 0.28},${insets.top + waveContentHeight * 0.25} Q ${width * 0.14},${insets.top + waveContentHeight * 0.05} 0,${insets.top + waveContentHeight * 0.12} Z`}
            fill={APP_COLORS.darkMaroon}
          />
          <Path
            d={`M ${width * 0.35},0 L ${width},0 L ${width},${insets.top + waveContentHeight * 0.72} Q ${width * 0.65},${insets.top + waveContentHeight * 0.52} ${width * 0.35},0 Z`}
            fill={APP_COLORS.deepMaroon}
            opacity={0.75}
          />
        </Svg>

        {/* Top-Right Language Switcher */}
        <View
          style={[
            styles.waveTopRow,
            { paddingHorizontal: wp(5), paddingTop: insets.top + hp(1.5) },
          ]}>
          <Pressable
            style={[
              styles.langPill,
              { paddingHorizontal: rs(13), paddingVertical: rs(5) },
            ]}
            onPress={() => setLang((prev) => (prev === 'en' ? 'ta' : 'en'))}>
            <Text style={[styles.langPillText, { fontSize: rf(11) }]}>
              {lang === 'en' ? 'EN / தமிழ்' : 'தமிழ் / EN'}
            </Text>
          </Pressable>
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}>
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: insets.top + waveContentHeight * 0.62,
              paddingHorizontal: wp(6),
              paddingBottom: hp(2.5),
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View>
            {/* Brand Avatar + Title Row */}
            <View
              style={[
                styles.brandRow,
                { gap: rs(14), marginBottom: hp(2) },
              ]}>
              <View
                style={[
                  styles.avatarCircle,
                  {
                    width: avatarSize,
                    height: avatarSize,
                    borderRadius: avatarSize / 2,
                  },
                ]}>
                <Image
                  source={require('@/assets/images/anachi-mark-foreground.png')}
                  style={styles.avatarImg}
                  resizeMode="contain"
                />
              </View>

              <View style={styles.brandTextBlock}>
                <Text style={[styles.brandEn, { fontSize: rf(18) }]}>
                  {APP_CONFIG.badgeLabel}
                </Text>
                <Text style={[styles.brandTa, { fontSize: rf(14) }]}>
                  {APP_CONFIG.nameTa}
                </Text>
              </View>
            </View>

            {/* Welcome Heading */}
            <View style={{ marginBottom: hp(2.4) }}>
              <Text style={[styles.welcomeHeading, { fontSize: rf(22) }]}>
                {t.welcome}
              </Text>
              <Text
                style={[
                  styles.welcomeSub,
                  { fontSize: rf(13), marginTop: rs(3) },
                ]}>
                {t.subtitle}
              </Text>
            </View>

            {/* Login Card */}
            <View
              style={[
                styles.card,
                {
                  borderRadius: rs(24),
                  padding: rs(22),
                  gap: rs(14),
                },
              ]}>
              <View
                style={[
                  styles.loginBadge,
                  { paddingHorizontal: rs(12), paddingVertical: rs(4) },
                ]}>
                <Text style={[styles.loginBadgeText, { fontSize: rf(10.5) }]}>
                  {t.badge}
                </Text>
              </View>

              <View style={{ gap: rs(4) }}>
                <Text style={[styles.cardTitle, { fontSize: rf(17) }]}>
                  {t.title}
                </Text>
                <Text style={[styles.cardDesc, { fontSize: rf(12) }]}>
                  {t.desc}
                </Text>
              </View>

              <View style={{ gap: rs(8) }}>
                <Text style={[styles.inputLabel, { fontSize: rf(11.5) }]}>
                  {t.label}
                </Text>
                <View
                  style={[
                    styles.phoneBox,
                    { borderRadius: rs(14) },
                  ]}>
                  <View
                    style={[
                      styles.prefixBox,
                      {
                        paddingHorizontal: rs(14),
                        paddingVertical: rs(13),
                      },
                    ]}>
                    <Text style={[styles.prefixText, { fontSize: rf(14) }]}>
                      +91
                    </Text>
                  </View>
                  <TextInput
                    style={[
                      styles.phoneInput,
                      {
                        paddingHorizontal: rs(14),
                        fontSize: rf(14.5),
                      },
                    ]}
                    keyboardType="phone-pad"
                    maxLength={10}
                    placeholder="98765 43210"
                    placeholderTextColor={APP_COLORS.textLightMuted}
                    value={mobile}
                    onChangeText={(v) => {
                      setMobile(v.replace(/[^0-9]/g, ''));
                      setError(null);
                    }}
                  />
                </View>
                {error && (
                  <Text style={[styles.errorText, { fontSize: rf(11) }]}>
                    {error}
                  </Text>
                )}
              </View>

              <Pressable
                style={[
                  styles.nextBtn,
                  {
                    paddingVertical: rs(14),
                    borderRadius: APP_RADII.pill,
                    marginTop: rs(4),
                    opacity: submitting ? 0.7 : 1,
                  },
                ]}
                disabled={submitting}
                onPress={() => void handleNext()}>
                <Text style={[styles.nextBtnText, { fontSize: rf(15) }]}>
                  {submitting ? (lang === 'ta' ? 'அனுப்புகிறது...' : 'Sending OTP...') : t.next}
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Bottom Security Footer */}
          <Text style={[styles.footerText, { fontSize: rf(11) }]}>
            {t.footer}
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: APP_COLORS.ivory,
  },
  flex: {
    flex: 1,
  },
  waveWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1,
  },
  waveTopRow: {
    width: '100%',
    alignItems: 'flex-end',
    zIndex: 2,
  },
  langPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    borderRadius: APP_RADII.pill,
  },
  langPillText: {
    ...APP_FONT_STYLES.caption,
    color: APP_COLORS.white,
    fontWeight: '700',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarCircle: {
    backgroundColor: APP_COLORS.deepMaroon,
    borderWidth: 2,
    borderColor: APP_COLORS.warmGold,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 6,
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  brandTextBlock: {
    justifyContent: 'center',
  },
  brandEn: {
    ...APP_FONT_STYLES.badge,
    color: APP_COLORS.maroon,
    letterSpacing: 0.6,
  },
  brandTa: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.darkMaroon,
    marginTop: 2,
  },
  welcomeHeading: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.darkMaroon,
  },
  welcomeSub: {
    ...APP_FONT_STYLES.body,
    color: APP_COLORS.textMuted,
  },
  card: {
    backgroundColor: APP_COLORS.white,
    borderWidth: 1,
    borderColor: APP_COLORS.goldBorder,
    shadowColor: APP_COLORS.deepMaroon,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 4,
  },
  loginBadge: {
    alignSelf: 'flex-start',
    backgroundColor: APP_COLORS.amberLight,
    borderRadius: APP_RADII.pill,
  },
  loginBadgeText: {
    ...APP_FONT_STYLES.badge,
    color: APP_COLORS.darkMaroon,
  },
  cardTitle: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.darkMaroon,
  },
  cardDesc: {
    ...APP_FONT_STYLES.body,
    color: APP_COLORS.textMuted,
  },
  inputLabel: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.darkMaroon,
  },
  phoneBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: APP_COLORS.maroonBorder,
    backgroundColor: APP_COLORS.white,
    overflow: 'hidden',
  },
  prefixBox: {
    backgroundColor: APP_COLORS.amberLight,
    borderRightWidth: 1,
    borderRightColor: APP_COLORS.maroonBorder,
  },
  prefixText: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.darkMaroon,
  },
  phoneInput: {
    flex: 1,
    ...APP_FONT_STYLES.caption,
    color: APP_COLORS.darkMaroon,
  },
  errorText: {
    ...APP_FONT_STYLES.caption,
    color: APP_COLORS.error,
  },
  nextBtn: {
    backgroundColor: APP_COLORS.deepMaroon,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: APP_COLORS.warmGold,
    shadowColor: APP_COLORS.deepMaroon,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 5,
  },
  nextBtnText: {
    ...APP_FONT_STYLES.button,
    color: APP_COLORS.gold,
  },
  footerText: {
    ...APP_FONT_STYLES.caption,
    color: APP_COLORS.textLightMuted,
    textAlign: 'center',
    paddingTop: 16,
  },
});
