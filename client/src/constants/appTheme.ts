import { Platform, TextStyle } from 'react-native';

export const APP_CONFIG = {
  nameEn: 'Anachi Kadai',
  nameTa: 'அண்ணாச்சி கடை',
  badgeLabel: 'ANACHI KADAI',
  aiNameEn: 'Anachi AI',
  aiNameTa: 'அண்ணாச்சி AI',
  taglineTa: 'உங்கள் அருகிலுள்ள நம்பிக்கையான மளிகைக் கடை',
  taglineEn: 'Your trusted neighborhood grocery store',
} as const;

export const APP_COLORS = {
  maroon: '#800000',
  deepMaroon: '#6B1218',
  darkMaroon: '#3B060A',
  gold: '#FFD700',
  warmGold: '#F4C430',
  ivory: '#FFFDF7',
  white: '#FFFFFF',
  amberLight: '#FEF3C7',
  amberSoft: 'rgba(254, 243, 199, 0.85)',
  goldBorder: 'rgba(255, 215, 0, 0.55)',
  goldTint: 'rgba(255, 215, 0, 0.25)',
  maroonBorder: 'rgba(107, 18, 24, 0.2)',
  maroonSubtle: 'rgba(107, 18, 24, 0.1)',
  textPrimary: '#6B1218',
  textMuted: 'rgba(107, 18, 24, 0.7)',
  textLightMuted: 'rgba(107, 18, 24, 0.55)',
  error: '#DC2626',
  successBg: '#DCFCE7',
  successText: '#166534',
} as const;

export const APP_FONTS = {
  tamil: Platform.select({
    ios: 'System',
    android: 'sans-serif',
    default: '"Noto Sans Tamil", sans-serif',
  }),
  english: Platform.select({
    ios: 'System',
    android: 'sans-serif',
    default: '"Poppins", sans-serif',
  }),
  medium: Platform.select({
    ios: 'System',
    android: 'sans-serif-medium',
    default: '"Noto Sans Tamil", "Poppins", sans-serif',
  }),
} as const;

export const APP_FONT_STYLES: Record<string, TextStyle> = {
  displayTitle: {
    fontFamily: APP_FONTS.tamil,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  heading: {
    fontFamily: APP_FONTS.medium,
    fontWeight: '800',
  },
  subheading: {
    fontFamily: APP_FONTS.tamil,
    fontWeight: '600',
  },
  body: {
    fontFamily: APP_FONTS.tamil,
    fontWeight: '500',
  },
  caption: {
    fontFamily: APP_FONTS.english,
    fontWeight: '600',
  },
  badge: {
    fontFamily: APP_FONTS.english,
    fontWeight: '900',
    letterSpacing: 1.1,
  },
  button: {
    fontFamily: APP_FONTS.medium,
    fontWeight: '800',
  },
};

export const APP_RADII = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;
