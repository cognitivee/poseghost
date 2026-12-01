import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radii } from '@/theme';

interface BezelProps {
  children: ReactNode;
  radius?: number;
  style?: StyleProp<ViewStyle>;
  coreStyle?: StyleProp<ViewStyle>;
}

/**
 * Double bezel: a hairline shell with 4pt of breathing room around an inner
 * core, so cards read as machined plates instead of flat rectangles.
 */
export function Bezel({ children, radius = radii.lg, style, coreStyle }: BezelProps) {
  return (
    <View style={[styles.shell, { borderRadius: radius }, style]}>
      <View
        style={[
          styles.core,
          { borderRadius: Math.max(radius - 4, 0) },
          coreStyle,
        ]}
      >
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    padding: 4,
    backgroundColor: colors.glassHighlight,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
  },
  core: {
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.04)',
  },
});
