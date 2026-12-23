import { Platform, useColorScheme } from 'react-native';

export type ThemeScheme = 'light' | 'dark';

export const Colors = {
  light: {
    backgroundGradient: ['#FDFCF9', '#F3F1FB', '#ECEBF7'] as const,
    orb1: 'rgba(99, 102, 241, 0.26)',
    orb2: 'rgba(139, 92, 246, 0.18)',
    orb3: 'rgba(212, 165, 55, 0.20)',
    surface: '#FFFFFF',
    surfaceTranslucent: 'rgba(255, 255, 255, 0.82)',
    surfaceSoft: '#F4F3FB',
    border: 'rgba(20, 19, 43, 0.08)',
    text: '#14132B',
    textSecondary: '#5B5A75',
    textMuted: '#8D8CA3',
    primary: '#4F46E5',
    primaryPressed: '#4338CA',
    primarySoft: '#ECEBFF',
    onPrimary: '#FFFFFF',
    gold: '#A87A1E',
    goldStrong: '#D4A537',
    goldSoft: '#FBF1DA',
    danger: '#D14343',
    dangerSoft: '#FDECEC',
    success: '#1C9A68',
    successSoft: '#E4F6EE',
    input: 'rgba(255, 255, 255, 0.90)',
    tabBar: 'rgba(255, 255, 255, 0.78)',
    shadow: '#1F1E45',
    overlay: 'rgba(20, 19, 43, 0.35)',
    scrim: 'rgba(20, 19, 43, 0.06)',
    white: '#FFFFFF',
  },
  dark: {
    backgroundGradient: ['#070A18', '#0C1028', '#131634'] as const,
    orb1: 'rgba(99, 102, 241, 0.30)',
    orb2: 'rgba(139, 92, 246, 0.20)',
    orb3: 'rgba(212, 165, 55, 0.14)',
    surface: '#171B36',
    surfaceTranslucent: 'rgba(23, 27, 54, 0.82)',
    surfaceSoft: '#1E2344',
    border: 'rgba(255, 255, 255, 0.08)',
    text: '#F3F4FF',
    textSecondary: '#B4B7D6',
    textMuted: '#7F84A8',
    primary: '#8E96FF',
    primaryPressed: '#7B84F5',
    primarySoft: 'rgba(99, 102, 241, 0.22)',
    onPrimary: '#0B0E1F',
    gold: '#E7C36A',
    goldStrong: '#E7C36A',
    goldSoft: 'rgba(231, 195, 106, 0.14)',
    danger: '#FF7B7B',
    dangerSoft: 'rgba(255, 123, 123, 0.14)',
    success: '#5FD3A0',
    successSoft: 'rgba(95, 211, 160, 0.14)',
    input: 'rgba(20, 24, 48, 0.85)',
    tabBar: 'rgba(16, 19, 40, 0.82)',
    shadow: '#000000',
    overlay: 'rgba(0, 0, 0, 0.55)',
    scrim: 'rgba(255, 255, 255, 0.05)',
    white: '#FFFFFF',
  },
} as const;

export type AppColors = (typeof Colors)[ThemeScheme];

export const Spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  xxxl: 40,
} as const;

export const Radius = {
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
} as const;

export const Typography = {
  display: { fontSize: 30, lineHeight: 36, fontWeight: '800' as const, letterSpacing: -0.6 },
  title: { fontSize: 24, lineHeight: 30, fontWeight: '800' as const, letterSpacing: -0.4 },
  heading: { fontSize: 19, lineHeight: 25, fontWeight: '700' as const, letterSpacing: -0.2 },
  subtitle: { fontSize: 16, lineHeight: 22, fontWeight: '600' as const },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' as const },
  label: { fontSize: 13, lineHeight: 18, fontWeight: '600' as const, letterSpacing: 0.2 },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '500' as const },
} as const;

export const Shadows = {
  card: Platform.select({
    ios: {
      shadowColor: '#1B1B3A',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.10,
      shadowRadius: 20,
    },
    android: { elevation: 4 },
    default: {},
  }),
  floating: Platform.select({
    ios: {
      shadowColor: '#1B1B3A',
      shadowOffset: { width: 0, height: 14 },
      shadowOpacity: 0.18,
      shadowRadius: 26,
    },
    android: { elevation: 10 },
    default: {},
  }),
} as const;

export const BottomInset = Platform.select({ ios: 92, android: 108, default: 92 });
export const MaxContentWidth = 720;

export function useAppTheme() {
  const scheme: ThemeScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return { scheme, isDark: scheme === 'dark', colors: Colors[scheme] };
}
