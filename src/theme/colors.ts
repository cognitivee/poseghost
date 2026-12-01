/**
 * PoseGhost's palette is deliberately narrow: OLED black, one warm off-white,
 * and a single lime accent. Anything else is opacity on top of those.
 */
export const palette = {
  ink: '#060607',
  surface: '#0C0C0E',
  surfaceRaised: '#141416',
  text: '#F5F5F0',
  textSecondary: '#A0A0A6',
  textMuted: '#5E5E66',
  accent: '#E4FF4F',
  accentPressed: '#CFEA3C',
  accentInk: '#0A0B02',
  success: '#79E8A4',
  danger: '#FF6F6F',
  black: '#000000',
  white: '#FFFFFF',
} as const;

export const colors = {
  background: palette.ink,
  surface: palette.surface,
  surfaceElevated: palette.surfaceRaised,
  border: 'rgba(255, 255, 255, 0.09)',
  hairline: 'rgba(255, 255, 255, 0.08)',
  glass: 'rgba(16, 16, 18, 0.72)',
  glassHighlight: 'rgba(255, 255, 255, 0.05)',
  textPrimary: palette.text,
  textSecondary: palette.textSecondary,
  textMuted: palette.textMuted,
  accent: palette.accent,
  accentPressed: palette.accentPressed,
  onAccent: palette.accentInk,
  danger: palette.danger,
  success: palette.success,
  black: palette.black,
  scrim: 'rgba(6, 6, 7, 0.72)',
  scrimStrong: 'rgba(6, 6, 7, 0.9)',
  ruleOfThirds: 'rgba(245, 245, 240, 0.18)',
  ghostStroke: 'rgba(245, 245, 240, 0.6)',
  controlFill: 'rgba(18, 18, 20, 0.72)',
  controlActive: palette.accent,
} as const;

export type ColorToken = keyof typeof colors;
