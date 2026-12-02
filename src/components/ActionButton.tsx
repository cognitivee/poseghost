import type { Icon } from 'phosphor-react-native';
import { ActivityIndicator, Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { colors, spacing, typography } from '@/theme';

interface ActionButtonProps {
  label: string;
  onPress: () => void;
  Icon: Icon;
  primary?: boolean;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function ActionButton({
  label,
  onPress,
  Icon,
  primary = false,
  loading = false,
  disabled = false,
  style,
}: ActionButtonProps) {
  const color = primary ? colors.ink : colors.textPrimary;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      style={({ pressed }) => [
        styles.button,
        primary && styles.primary,
        style,
        pressed && styles.pressed,
      ]}
    >
      {loading ? <ActivityIndicator size="small" color={color} /> : <Icon size={19} color={color} />}
      <Text style={[styles.label, { color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
    gap: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 3,
  },
  primary: { backgroundColor: colors.textPrimary },
  label: { ...typography.label, flexShrink: 1 },
  pressed: { opacity: 0.62 },
});
