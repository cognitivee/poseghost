import { StyleSheet, type TextStyle } from 'react-native';

import { colors } from './colors';

export const fonts = {
  regular: 'Geist_400Regular',
  medium: 'Geist_500Medium',
  semibold: 'Geist_600SemiBold',
  bold: 'Geist_700Bold',
  mono: 'GeistMono_400Regular',
  monoMedium: 'GeistMono_500Medium',
} as const;

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  section: 64,
} as const;

export const radii = {
  sm: 10,
  md: 16,
  lg: 26,
  xl: 34,
  xxl: 40,
  pill: 999,
} as const;

export const control = {
  toolbarButton: 46,
  shutter: 78,
  shutterRing: 96,
  opacitySliderHeight: 48,
  hitSlop: { top: 12, bottom: 12, left: 12, right: 12 },
} as const;

export const overlay = {
  minOpacity: 0.05,
  maxOpacity: 0.95,
  defaultOpacity: 0.45,
  minScale: 0.35,
  maxScale: 4,
} as const;

export const motion = {
  /** Heavy, no-overshoot easing used for entrances. */
  curve: [0.32, 0.72, 0, 1] as const,
  entrance: 720,
  stagger: 90,
} as const;

export const typography = {
  display: {
    fontFamily: fonts.semibold,
    fontSize: 42,
    lineHeight: 46,
    letterSpacing: -1.7,
  } satisfies TextStyle,
  title: {
    fontFamily: fonts.semibold,
    fontSize: 25,
    lineHeight: 31,
    letterSpacing: -0.8,
  } satisfies TextStyle,
  body: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 23,
    letterSpacing: -0.1,
  } satisfies TextStyle,
  label: {
    fontFamily: fonts.medium,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: -0.1,
  } satisfies TextStyle,
  caption: {
    fontFamily: fonts.medium,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
  } satisfies TextStyle,
  mono: {
    fontFamily: fonts.mono,
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 0.6,
  } satisfies TextStyle,
} as const;

export const sharedStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
