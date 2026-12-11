import React, { useEffect, useRef, useState } from 'react';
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
import { ChevronLeft } from 'lucide-react-native';

import {
  APP_COLORS,
  APP_CONFIG,
  APP_FONT_STYLES,
  APP_RADII,
} from '@/constants/appTheme';
import {
  authApi,
  CustomerProfile,
  getApiErrorMessage,
} from '@/services/apiClient';
import { useResponsive } from '@/utils/responsive';

export interface OtpVerifiedPayload {
  token: string;
  customer: CustomerProfile;
  isNewUser: boolean;
}

interface OtpScreenViewProps {
  phone?: string;
  initialLang?: 'en' | 'ta';
  onBack?: () => void;
  onVerified?: (payload?: OtpVerifiedPayload) => void | Promise<void>;
}

const COPY = {
  en: {
    heading: 'Verify Mobile 🔐',
    subtitle: 'Almost there! Confirm your 4-digit code',
    backEdit: 'Back',
    demoBadge: 'Demo OTP: 1234',
    title: 'Enter 4-Digit OTP',
    sentPrefix: 'Sent to',
    error: 'Invalid OTP! Enter 1234 for Demo',
    saveError: 'Unable to save your sign-in. Please try again.',
    verify: 'Verify & Login  ✓',
    resendIn: 'Resend in:',
    resendNow: 'Resend OTP',
    autoFill: 'Auto-fill 1234',
    footer: '100% Secure OTP Verification • AnachiKadai',
  },
  ta: {
    heading: 'OTP சரிபார்ப்பு 🔐',
    subtitle: 'உங்கள் 4-இலக்க குறியீட்டை உள்ளிடவும்',
    backEdit: 'பின்செல்',
    demoBadge: 'Demo OTP: 1234',
    title: '4-இலக்க OTP உள்ளிடவும்',
    sentPrefix: 'அனுப்பப்பட்ட எண்:',
    error: 'தவறான OTP! (Demo-விற்கு 1234 என உள்ளிடவும்)',
    saveError: 'உள்நுழைவைச் சேமிக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.',
    verify: 'சரிபார்த்து உள்நுழை  ✓',
    resendIn: 'மீண்டும் அனுப்ப:',
    resendNow: 'OTP மீண்டும் அனுப்பு',
    autoFill: 'Auto-fill 1234',
    footer: '100% பாதுகாப்பான OTP சரிபார்ப்பு • AnachiKadai',
  },
} as const;

export function OtpScreenView({
  phone = '9876543210',
  initialLang = 'en',
  onBack,
  onVerified,
}: OtpScreenViewProps) {
  const { width, rs, rf, wp, hp } = useResponsive();
  const insets = useSafeAreaInsets();
  const [lang, setLang] = useState<'en' | 'ta'>(initialLang);
  const [digits, setDigits] = useState(['', '', '', '']);
  const [focusedIdx, setFocusedIdx] = useState<number>(0);
  const [secondsLeft, setSecondsLeft] = useState(30);
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  const inputRefs = useRef<Array<React.ComponentRef<typeof TextInput> | null>>([
    null,
    null,
    null,
    null,
  ]);

  const t = COPY[lang];
  const waveContentHeight = hp(19);
  const waveHeight = waveContentHeight + insets.top;
  const avatarSize = rs(86);

  const formattedPhone =
    phone.length === 10
      ? `+91 ${phone.slice(0, 5)} ${phone.slice(5)}`
      : `+91 ${phone}`;

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  const handleDigitChange = (index: number, value: string) => {
    const clean = value.replace(/[^0-9]/g, '');
    setError(null);

    if (clean.length > 1) {
      const pasted = clean.slice(0, 4).split('');
      const next = ['', '', '', ''];
      pasted.forEach((ch, i) => {
        next[i] = ch;
      });
      setDigits(next);
      const nextFocus = Math.min(pasted.length, 3);
      inputRefs.current[nextFocus]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = clean;
    setDigits(next);

    if (clean && index < 3) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (index: number, key: string) => {
    if (key === 'Backspace' && !digits[index] && index > 0) {
      const next = [...digits];
      next[index - 1] = '';
      setDigits(next);
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async () => {
    if (verifying) return;
    const code = digits.join('');
    if (!/^\d{4}$/.test(code)) {
      setError(t.error);
      return;
    }

    setError(null);
    setVerifying(true);
    try {
      const authResult = await authApi.verifyOtp(phone, code, lang);
      await onVerified?.(authResult);
    } catch (verificationError) {
      setError(getApiErrorMessage(verificationError, t.error));
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    setError(null);
    try {
      const res = await authApi.resendOtp(phone, lang);
      setSecondsLeft(res.resendCooldownSeconds || 30);
    } catch (resendError) {
      setError(getApiErrorMessage(resendError, t.saveError));
    }
  };

  const handleAutoFill = () => {
    setDigits(['1', '2', '3', '4']);
    setError(null);
    inputRefs.current[3]?.focus();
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

        <View
          style={[
            styles.waveTopRow,
            {
              paddingHorizontal: wp(5),
              paddingTop: insets.top + hp(1.5),
            },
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
                  resizeMode="cover"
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

            {/* Heading */}
            <View style={{ marginBottom: hp(2.2) }}>
              <Text style={[styles.welcomeHeading, { fontSize: rf(22) }]}>
                {t.heading}
              </Text>
              <Text
                style={[
                  styles.welcomeSub,
                  { fontSize: rf(13), marginTop: rs(3) },
                ]}>
                {t.subtitle}
              </Text>
            </View>

            {/* OTP Card */}
            <View
              style={[
                styles.card,
                {
                  borderRadius: rs(24),
                  padding: rs(22),
                  gap: rs(15),
                },
              ]}>
              {/* Top Action Row: Back + Demo Badge */}
              <View style={styles.cardTopRow}>
                <Pressable
                  style={[
                    styles.backChip,
                    {
                      paddingHorizontal: rs(10),
                      paddingVertical: rs(5),
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: rs(2),
                    },
                  ]}
                  onPress={onBack}>
                  <ChevronLeft size={rs(14)} color={APP_COLORS.darkMaroon} />
                  <Text style={[styles.backChipText, { fontSize: rf(11) }]}>
                    {t.backEdit}
                  </Text>
                </Pressable>

                <View
                  style={[
                    styles.demoPill,
                    { paddingHorizontal: rs(10), paddingVertical: rs(4) },
                  ]}>
                  <Text style={[styles.demoPillText, { fontSize: rf(10.5) }]}>
                    {t.demoBadge}
                  </Text>
                </View>
              </View>

              <View style={{ gap: rs(4) }}>
                <Text style={[styles.cardTitle, { fontSize: rf(17) }]}>
                  {t.title}
                </Text>
                <Text style={[styles.cardDesc, { fontSize: rf(12) }]}>
                  {t.sentPrefix}{' '}
                  <Text style={styles.phoneHighlight}>{formattedPhone}</Text>
                </Text>
              </View>

              {/* 4-Digit OTP Boxes */}
              <View style={[styles.otpRow, { gap: rs(10) }]}>
                {digits.map((digit, idx) => {
                  const isFocused = focusedIdx === idx;
                  return (
                    <TextInput
                      key={idx}
                      ref={(el) => {
                        inputRefs.current[idx] = el;
                      }}
                      style={[
                        styles.otpBox,
                        {
                          height: rs(56),
                          borderRadius: rs(16),
                          fontSize: rf(22),
                        },
                        isFocused && styles.otpBoxFocused,
                      ]}
                      keyboardType="number-pad"
                      maxLength={1}
                      value={digit}
                      onFocus={() => setFocusedIdx(idx)}
                      onChangeText={(val) => handleDigitChange(idx, val)}
                      onKeyPress={({ nativeEvent }) =>
                        handleKeyPress(idx, nativeEvent.key)
                      }
                      autoFocus={idx === 0}
                    />
                  );
                })}
              </View>

              {error && (
                <Text style={[styles.errorText, { fontSize: rf(11.5) }]}>
                  {error}
                </Text>
              )}

              <Pressable
                style={[
                  styles.verifyBtn,
                  {
                    paddingVertical: rs(14),
                    borderRadius: APP_RADII.pill,
                    opacity: verifying ? 0.7 : 1,
                  },
                ]}
                disabled={verifying}
                onPress={() => void handleVerify()}>
                <Text style={[styles.verifyBtnText, { fontSize: rf(15) }]}>
                  {verifying ? (lang === 'ta' ? 'சரிபார்க்கிறது...' : 'Verifying...') : t.verify}
                </Text>
              </Pressable>

              {/* Resend + Auto-fill */}
              <View style={styles.bottomActionsRow}>
                {secondsLeft > 0 ? (
                  <Text style={[styles.resendTimer, { fontSize: rf(11.5) }]}>
                    {t.resendIn}{' '}
                    <Text style={styles.timerBold}>
                      00:{secondsLeft < 10 ? `0${secondsLeft}` : secondsLeft}
                    </Text>
                  </Text>
                ) : (
                  <Pressable onPress={() => void handleResend()}>
                    <Text style={[styles.resendLink, { fontSize: rf(12) }]}>
                      {t.resendNow}
                    </Text>
                  </Pressable>
                )}

                <Pressable
                  style={[
                    styles.autoFillBtn,
                    { paddingHorizontal: rs(10), paddingVertical: rs(5) },
                  ]}
                  onPress={handleAutoFill}>
                  <Text style={[styles.autoFillText, { fontSize: rf(11) }]}>
                    {t.autoFill}
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>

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
    borderColor: APP_COLORS.white,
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
    color: '#D4A017',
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
    borderColor: 'rgba(244, 196, 48, 0.35)',
    shadowColor: APP_COLORS.deepMaroon,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 4,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backChip: {
    backgroundColor: '#EFE6E2',
    borderRadius: APP_RADII.pill,
  },
  backChipText: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.darkMaroon,
  },
  demoPill: {
    backgroundColor: '#FACC15',
    borderRadius: APP_RADII.pill,
  },
  demoPillText: {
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
  phoneHighlight: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.maroon,
  },
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  otpBox: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: 'rgba(107, 18, 24, 0.2)',
    backgroundColor: APP_COLORS.ivory,
    textAlign: 'center',
    fontWeight: '900',
    color: APP_COLORS.darkMaroon,
  },
  otpBoxFocused: {
    borderColor: APP_COLORS.maroon,
    backgroundColor: APP_COLORS.white,
    shadowColor: APP_COLORS.gold,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 6,
    elevation: 3,
  },
  errorText: {
    ...APP_FONT_STYLES.caption,
    color: APP_COLORS.error,
  },
  verifyBtn: {
    backgroundColor: '#FACC15',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 5,
  },
  verifyBtnText: {
    ...APP_FONT_STYLES.button,
    color: APP_COLORS.darkMaroon,
  },
  bottomActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  resendTimer: {
    ...APP_FONT_STYLES.body,
    color: APP_COLORS.textMuted,
  },
  timerBold: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.maroon,
  },
  resendLink: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.maroon,
    textDecorationLine: 'underline',
  },
  autoFillBtn: {
    backgroundColor: '#FEF3C7',
    borderRadius: APP_RADII.sm,
  },
  autoFillText: {
    ...APP_FONT_STYLES.caption,
    color: APP_COLORS.darkMaroon,
    fontWeight: '700',
  },
  footerText: {
    ...APP_FONT_STYLES.caption,
    color: APP_COLORS.textLightMuted,
    textAlign: 'center',
    paddingTop: 16,
  },
});
