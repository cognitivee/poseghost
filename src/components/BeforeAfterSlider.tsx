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
              width,
              height,
              transform: [
                { translateX: referenceTransform.translateX * width },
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
            <CaretLeft size={12} weight="bold" color={colors.textPrimary} />
            <CaretRight size={12} weight="bold" color={colors.textPrimary} />
          </View>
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
    width: 3,
    backgroundColor: colors.textPrimary,
    borderRightWidth: 1,
    borderRightColor: colors.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  knob: {
    width: 36,
    height: 26,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: colors.textPrimary,
    backgroundColor: colors.black,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
