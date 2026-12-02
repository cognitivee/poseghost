import { CaretLeft, CaretRight } from 'phosphor-react-native';
import { useCallback, useState } from 'react';
import {
  Image,
  StyleSheet,
  View,
  type AccessibilityActionEvent,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';

import { colors } from '@/theme';
import type { OverlayTransform } from '@/types/camera';
import { projectReference } from '@/utils/comparisonGeometry';

const GRIP_WIDTH = 36;

interface BeforeAfterSliderProps {
  referenceUri: string;
  captureUri: string;
  referenceTransform: OverlayTransform;
  referenceMirrored: boolean;
  referenceViewport?: { width: number; height: number };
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
 */
export function BeforeAfterSlider({
  referenceUri,
  captureUri,
  referenceTransform,
  referenceMirrored,
  referenceViewport,
  width,
  height,
}: BeforeAfterSliderProps) {
  const frame = { width, height };
  const viewport = referenceViewport && referenceViewport.width > 0 && referenceViewport.height > 0
    ? referenceViewport
    : frame;
  const placement = projectReference(referenceTransform, viewport, frame);

  const reveal = useSharedValue(0.5);
  const [revealPercent, setRevealPercent] = useState(50);

  const syncRevealPercent = useCallback((value: number) => {
    setRevealPercent((current) => (current === value ? current : value));
  }, []);

  const handleAccessibilityAction = useCallback(
    (event: AccessibilityActionEvent) => {
      const step = event.nativeEvent.actionName === 'increment' ? 0.05 : -0.05;
      const next = clamp01(reveal.get() + step);
      reveal.set(next);
      syncRevealPercent(Math.round(next * 100));
    },
    [reveal, syncRevealPercent],
  );

  const pan = Gesture.Pan()
    .minDistance(0)
    .maxPointers(1)
    .shouldCancelWhenOutside(false)
    .onBegin((event) => {
      reveal.value = clamp01(event.x / width);
    })
    .onUpdate((event) => {
      reveal.value = clamp01(event.x / width);
    })
    .onFinalize(() => {
      runOnJS(syncRevealPercent)(Math.round(reveal.value * 100));
    });

  const clipStyle = useAnimatedStyle(() => ({ width: reveal.value * width }));
  const handleStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: reveal.value * width - 1 }],
  }));

  const gripStyle = useAnimatedStyle(() => {
    const center = reveal.value * width;
    return { transform: [{ translateX: Math.min(Math.max(GRIP_WIDTH / 2, center), width - GRIP_WIDTH / 2) - center }] };
  });

  return (
    <GestureDetector gesture={pan}>
      <View
        style={[styles.frame, { width, height }]}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Compare the reference with your capture"
        accessibilityValue={{ min: 0, max: 100, now: revealPercent, text: `${revealPercent}% reference` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={handleAccessibilityAction}
      >
        <Image
          source={{ uri: captureUri }}
          style={{ width, height }}
          resizeMode="contain"
          accessible={false}
        />

        <Animated.View style={[styles.clip, { height }, clipStyle]}>
          <Image
            source={{ uri: referenceUri }}
            style={{
              position: 'absolute',
              width: placement.width,
              height: placement.height,
              left: placement.left,
              top: placement.top,
              transform: [
                { translateX: placement.translateX },
                { translateY: placement.translateY },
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
          <Animated.View style={[styles.knob, gripStyle]}>
            <CaretLeft size={12} weight="regular" color={colors.textPrimary} />
            <View style={styles.gripIndex} />
            <CaretRight size={12} weight="regular" color={colors.textPrimary} />
          </Animated.View>
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', backgroundColor: colors.black },
  clip: {
    position: 'absolute',
    top: 0,
    left: 0,
    overflow: 'hidden',
    backgroundColor: colors.black,
  },
  handle: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: 2,
    backgroundColor: colors.textPrimary,
    borderRightWidth: 1,
    borderRightColor: colors.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gripIndex: { width: 2, height: 12, backgroundColor: colors.accent },
  knob: {
    width: GRIP_WIDTH,
    height: 24,
    borderRadius: 2,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.textMuted,
    backgroundColor: colors.hud,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
