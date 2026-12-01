import type { Icon } from 'phosphor-react-native';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { colors, fonts, radii, spacing } from '@/theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface PillButtonProps {
  label: string;
  onPress: () => void;
  Icon: Icon;
  variant?: 'accent' | 'glass';
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function PillButton({
  label,
  onPress,
  Icon,
  variant = 'accent',
  loading = false,
  disabled = false,
  style,
}: PillButtonProps) {
  const pressed = useSharedValue(0);
  const isAccent = variant === 'accent';

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: withSpring(1 - pressed.value * 0.02, { damping: 18, stiffness: 260 }) }],
  }));

  return (
    <AnimatedPressable
      onPress={onPress}
      disabled={disabled || loading}
      onPressIn={() => {
        pressed.value = 1;
      }}
      onPressOut={() => {
        pressed.value = 0;
      }}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      style={[
        styles.root,
        isAccent ? styles.accent : styles.glass,
        (disabled || loading) && styles.disabled,
        animatedStyle,
        style,
      ]}
    >
      <Text style={[styles.label, isAccent ? styles.labelAccent : styles.labelGlass]}>{label}</Text>
      <View style={[styles.trailing, isAccent ? styles.trailingAccent : styles.trailingGlass]}>
        {loading ? (
          <ActivityIndicator size="small" color={isAccent ? colors.onAccent : colors.textPrimary} />
        ) : (
          <Icon size={17} weight="light" color={isAccent ? colors.onAccent : colors.textPrimary} />
        )}
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  root: {
    height: 58,
    borderRadius: radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: spacing.lg,
    paddingRight: 6,
    borderWidth: StyleSheet.hairlineWidth,
  },
  accent: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  glass: {
    backgroundColor: colors.controlFill,
    borderColor: colors.hairline,
  },
  disabled: {
    opacity: 0.5,
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: 15,
    letterSpacing: -0.2,
  },
  labelAccent: {
    color: colors.onAccent,
  },
  labelGlass: {
    color: colors.textPrimary,
  },
  trailing: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trailingAccent: {
    backgroundColor: 'rgba(10, 11, 2, 0.14)',
  },
  trailingGlass: {
    backgroundColor: colors.glassHighlight,
  },
});
