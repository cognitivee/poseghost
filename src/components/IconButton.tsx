import type { Icon } from 'phosphor-react-native';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, control, typography } from '@/theme';

interface IconButtonProps {
  Icon: Icon;
  label: string;
  caption?: string;
  onPress: () => void;
  active?: boolean;
  disabled?: boolean;
  busy?: boolean;
}

export function IconButton({
  Icon,
  label,
  caption,
  onPress,
  active = false,
  disabled = false,
  busy = false,
}: IconButtonProps) {
  const color = disabled ? colors.textMuted : active ? colors.accent : colors.textPrimary;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || busy}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || busy, selected: active, busy }}
      style={({ pressed }) => [styles.button, active && styles.active, pressed && styles.pressed]}
    >
      {busy ? (
        <ActivityIndicator size="small" color={color} />
      ) : (
        <Icon size={22} weight="regular" color={color} />
      )}
      {caption ? <Text style={[styles.caption, { color }]}>{caption}</Text> : null}
      {active ? <View style={styles.selection} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minWidth: control.toolbarButton,
    paddingHorizontal: 6,
    paddingBottom: 4,
    minHeight: control.toolbarButton,
    alignItems: 'center',
    justifyContent: 'center',
  },
  active: { backgroundColor: colors.hudSelected, borderRadius: 4 },
  selection: { position: 'absolute', bottom: 3, width: 8, height: 2, backgroundColor: colors.accent },
  caption: { ...typography.caption, textAlign: 'center' },
  pressed: { backgroundColor: colors.surfaceElevated },
});
