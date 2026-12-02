import type { TextStyle } from 'react-native';

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const control = {
  toolbarButton: 48,
  shutter: 54,
  shutterRing: 70,
  opacitySliderHeight: 48,
} as const;

export const overlay = {
  minOpacity: 0.05,
  maxOpacity: 0.95,
  defaultOpacity: 0.45,
  minScale: 0.35,
  maxScale: 4,
} as const;

export const typography = {
  libraryTitle: { fontFamily: 'Geist_600SemiBold', fontSize: 40, lineHeight: 46, letterSpacing: -1.7 },
  sectionTitle: { fontFamily: 'Geist_600SemiBold', fontSize: 18, letterSpacing: -0.35 },
  title: { fontFamily: 'Geist_600SemiBold', fontSize: 24, letterSpacing: -0.65 },
  body: { fontFamily: 'Geist_400Regular', fontSize: 15, lineHeight: 22 },
  label: { fontFamily: 'Geist_500Medium', fontSize: 14 },
  caption: { fontFamily: 'Geist_500Medium', fontSize: 12 },
} satisfies Record<string, TextStyle>;
