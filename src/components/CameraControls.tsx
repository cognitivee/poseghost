import { ArrowsClockwise, ArrowCounterClockwise, ArrowsLeftRight, Lightning, LightningSlash, Lock, LockOpen } from 'phosphor-react-native';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';

import { Bezel } from '@/components/Bezel';
import { IconButton } from '@/components/IconButton';
import { OpacitySlider } from '@/components/OpacitySlider';
import { colors, control, overlay as overlayTokens, radii, spacing } from '@/theme';
import type { FlashMode } from '@/types/camera';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const FLASH_ICON = {
  off: LightningSlash,
  on: Lightning,
  auto: Lightning,
} as const;

const FLASH_LABEL: Record<FlashMode, string> = {
  off: 'Flash off',
  on: 'Flash on',
  auto: 'Flash auto',
};

interface ShutterButtonProps {
  onPress: () => void;
  busy: boolean;
  ready: boolean;
}

function ShutterButton({ onPress, busy, ready }: ShutterButtonProps) {
  const pressed = useSharedValue(0);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: withSpring(1 - pressed.value * 0.06, { damping: 16, stiffness: 280 }) }],
  }));

  return (
    <AnimatedPressable
      onPress={onPress}
      disabled={busy || !ready}
      onPressIn={() => {
        pressed.value = 1;
      }}
      onPressOut={() => {
        pressed.value = 0;
      }}
      accessibilityRole="button"
      accessibilityLabel="Take photo"
      accessibilityState={{ disabled: busy || !ready, busy }}
      style={[styles.ring, !ready && styles.ringIdle, animatedStyle]}
    >
      <View style={styles.core}>
        {busy ? <ActivityIndicator color={colors.onAccent} /> : null}
      </View>
    </AnimatedPressable>
  );
}

interface CameraControlsProps {
  opacity: SharedValue<number>;
  flash: FlashMode;
  locked: boolean;
  mirrored: boolean;
  isCapturing: boolean;
  isReady: boolean;
  onCycleFlash: () => void;
  onToggleLock: () => void;
  onToggleMirror: () => void;
  onResetOverlay: () => void;
  onFlipCamera: () => void;
  onShutter: () => void;
}

export function CameraControls({
  opacity,
  flash,
  locked,
  mirrored,
  isCapturing,
  isReady,
  onCycleFlash,
  onToggleLock,
  onToggleMirror,
  onResetOverlay,
  onFlipCamera,
  onShutter,
}: CameraControlsProps) {
  return (
    <Bezel radius={radii.xl} style={styles.island} coreStyle={styles.islandCore}>
      <OpacitySlider
        opacity={opacity}
        min={overlayTokens.minOpacity}
        max={overlayTokens.maxOpacity}
      />

      <View style={styles.toggleRow}>
        <IconButton
          Icon={FLASH_ICON[flash]}
          label={FLASH_LABEL[flash]}
          onPress={onCycleFlash}
          active={flash !== 'off'}
        />
        <IconButton
          Icon={ArrowsLeftRight}
          label="Mirror the reference"
          onPress={onToggleMirror}
          active={mirrored}
        />
        <IconButton
          Icon={locked ? Lock : LockOpen}
          label={locked ? 'Unlock the overlay' : 'Lock the overlay'}
          onPress={onToggleLock}
          active={locked}
        />
        <IconButton
          Icon={ArrowCounterClockwise}
          label="Reset the overlay"
          onPress={onResetOverlay}
        />
      </View>

      <View style={styles.shutterRow}>
        <View style={styles.side}>
          <IconButton Icon={ArrowsClockwise} label="Switch camera" onPress={onFlipCamera} />
        </View>

        <ShutterButton onPress={onShutter} busy={isCapturing} ready={isReady} />

        <View style={styles.side} />
      </View>
    </Bezel>
  );
}

const styles = StyleSheet.create({
  island: {
    marginHorizontal: spacing.sm,
  },
  islandCore: {
    backgroundColor: 'rgba(11, 11, 13, 0.84)',
    gap: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.md,
  },
  shutterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  side: {
    flex: 1,
    alignItems: 'flex-start',
  },
  ring: {
    width: control.shutterRing,
    height: control.shutterRing,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: 'rgba(245, 245, 240, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringIdle: {
    opacity: 0.5,
  },
  core: {
    width: control.shutter,
    height: control.shutter,
    borderRadius: radii.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
