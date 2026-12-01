import { useCallback, useState } from 'react';
import {
  Image,
  StyleSheet,
  Text,
  View,
  type AccessibilityActionEvent,
  type LayoutChangeEvent,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';

import { colors, radii, spacing, typography } from '@/theme';
import type { OverlayTransform } from '@/types/camera';

interface BeforeAfterSliderProps {
  referenceUri: string;
  captureUri: string;
  referenceTransform: OverlayTransform;
  referenceMirrored: boolean;
  width: number;
  height: number;
}

function clamp01(value: number): number {
  'worklet';
  return Math.min(Math.max(value, 0), 1);
}

/**
 * Splits the frame between the reference (left) and the capture (right). The
 * divider runs on the UI thread so dragging stays smooth over full-res images.
 *
 * The width is measured from the frame instead of trusting the parent: the
 * bezel eats a few points, and mapping the touch against the outer width made
 * the divider stop short of the finger at the right edge.
 */
export function BeforeAfterSlider({
  referenceUri,
  captureUri,
  referenceTransform,
  referenceMirrored,
  width,
  height,
}: BeforeAfterSliderProps) {
  const reveal = useSharedValue(0.5);
  const frameWidth = useSharedValue(width);
  const [measuredWidth, setMeasuredWidth] = useState(width);
  const [revealPercent, setRevealPercent] = useState(50);

  const syncRevealPercent = useCallback((value: number) => {
    setRevealPercent((current) => (current === value ? current : value));
  }, []);

  useAnimatedReaction(
    () => Math.round(reveal.value * 100),
    (current, previous) => {
      if (current !== previous) {
        runOnJS(syncRevealPercent)(current);
      }
    },
    [syncRevealPercent],
  );

  const handleAccessibilityAction = useCallback(
    (event: AccessibilityActionEvent) => {
      const step = event.nativeEvent.actionName === 'increment' ? 0.05 : -0.05;
      const next = clamp01(reveal.get() + step);
      reveal.set(next);
      syncRevealPercent(Math.round(next * 100));
    },
    [reveal, syncRevealPercent],
  );

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const next = event.nativeEvent.layout.width;
      frameWidth.value = next;
      setMeasuredWidth(next);
    },
    [frameWidth],
  );

  const pan = Gesture.Pan()
    .minDistance(0)
    .maxPointers(1)
    .shouldCancelWhenOutside(false)
    .onBegin((event) => {
      reveal.value = clamp01(event.x / frameWidth.value);
    })
    .onUpdate((event) => {
      reveal.value = clamp01(event.x / frameWidth.value);
    });

  const clipStyle = useAnimatedStyle(() => ({ width: reveal.value * frameWidth.value }));
  const handleStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: reveal.value * frameWidth.value - 1 }],
  }));

  return (
    <GestureDetector gesture={pan}>
      <View
        style={[styles.frame, { width, height }]}
        onLayout={handleLayout}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Compare the reference with your capture"
        accessibilityValue={{ min: 0, max: 100, now: revealPercent }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={handleAccessibilityAction}
      >
        <Image
          source={{ uri: captureUri }}
          style={{ width: measuredWidth, height }}
          resizeMode="contain"
          accessible={false}
        />

        <Animated.View style={[styles.clip, { height }, clipStyle]}>
          <Image
            source={{ uri: referenceUri }}
            style={{
              width: measuredWidth,
              height,
              transform: [
                { translateX: referenceTransform.translateX * measuredWidth },
                { translateY: referenceTransform.translateY * height },
                { rotate: `${referenceTransform.rotation}deg` },
                { scale: referenceTransform.scale },
                { scaleX: referenceMirrored ? -1 : 1 },
              ],
            }}
            resizeMode="contain"
            accessible={false}
          />
        </Animated.View>

        <Animated.View style={[styles.handle, handleStyle]} pointerEvents="none">
          <View style={styles.knob}>
            <View style={styles.knobLine} />
            <View style={styles.knobLine} />
          </View>
        </Animated.View>

        <View style={styles.labelRow} pointerEvents="none">
          <Text style={styles.label}>Reference</Text>
          <Text style={styles.label}>Capture</Text>
        </View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  frame: {
    borderRadius: radii.md,
    overflow: 'hidden',
    backgroundColor: colors.black,
  },
  clip: {
    position: 'absolute',
    top: 0,
    left: 0,
    overflow: 'hidden',
  },
  handle: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: 2,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  knob: {
    width: 34,
    height: 34,
    borderRadius: radii.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  knobLine: {
    width: 12,
    height: 2,
    borderRadius: 1,
    backgroundColor: colors.onAccent,
  },
  labelRow: {
    position: 'absolute',
    left: spacing.sm,
    right: spacing.sm,
    bottom: spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  label: {
    ...typography.caption,
    color: colors.textPrimary,
    backgroundColor: colors.scrimStrong,
    paddingHorizontal: spacing.xs,
    paddingVertical: 3,
    borderRadius: radii.sm,
    overflow: 'hidden',
  },
});
