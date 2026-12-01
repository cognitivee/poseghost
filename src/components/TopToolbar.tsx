import { Camera, CaretLeft, GridFour } from 'phosphor-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { IconButton } from '@/components/IconButton';
import { colors, fonts, radii, spacing } from '@/theme';

interface TopToolbarProps {
  onBack: () => void;
  gridEnabled: boolean;
  onToggleGrid: () => void;
  hdrEnabled: boolean;
  hdrSessionEnabled: boolean | null;
  hdrSupported: boolean;
  onToggleHdr: () => void;
  onNativeCamera: () => void;
  nativeCameraBusy: boolean;
}

export function TopToolbar({
  onBack,
  gridEnabled,
  onToggleGrid,
  hdrEnabled,
  hdrSessionEnabled,
  hdrSupported,
  onToggleHdr,
  onNativeCamera,
  nativeCameraBusy,
}: TopToolbarProps) {
  const hdrActive = hdrSupported && hdrSessionEnabled === true;
  const hdrPending = hdrSupported && hdrEnabled && !hdrActive;
  const hdrAccessibilityLabel = !hdrSupported
    ? 'Hardware HDR is not supported'
    : hdrSessionEnabled === null
      ? 'Hardware HDR status is not available yet'
      : hdrActive
        ? 'Hardware HDR is active'
        : hdrEnabled
          ? 'Hardware HDR was requested but is not active'
          : 'Hardware HDR is off';

  return (
    <View style={styles.container}>
      <IconButton Icon={CaretLeft} label="Close camera" onPress={onBack} />

      <View style={styles.group}>
        <Pressable
          onPress={onToggleHdr}
          disabled={!hdrSupported}
          accessibilityRole="switch"
          accessibilityLabel={hdrAccessibilityLabel}
          accessibilityState={{ checked: hdrActive, disabled: !hdrSupported }}
          style={({ pressed }) => [
            styles.pill,
            hdrActive && styles.pillActive,
            hdrPending && styles.pillPending,
            !hdrSupported && styles.pillDisabled,
            pressed && styles.pillPressed,
          ]}
        >
          <Text
            style={[
              styles.pillLabel,
              hdrActive && styles.pillLabelActive,
              hdrPending && styles.pillLabelPending,
            ]}
          >
            HDR
          </Text>
        </Pressable>

        <IconButton
          Icon={GridFour}
          label="Rule of thirds grid"
          onPress={onToggleGrid}
          active={gridEnabled}
        />

        <IconButton
          Icon={Camera}
          label="Use the native camera"
          onPress={onNativeCamera}
          disabled={nativeCameraBusy}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
  },
  group: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  pill: {
    height: 46,
    minWidth: 62,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.controlFill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
  },
  pillActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  pillPending: {
    borderColor: colors.accent,
  },
  pillLabelPending: {
    color: colors.accent,
  },
  pillDisabled: {
    opacity: 0.4,
  },
  pillPressed: {
    opacity: 0.72,
  },
  pillLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    letterSpacing: 1.4,
    color: colors.textPrimary,
  },
  pillLabelActive: {
    color: colors.onAccent,
  },
});
