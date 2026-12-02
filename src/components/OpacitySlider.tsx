import { useCallback, useRef, useState, type ComponentRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';

import { colors, control, spacing, typography } from '@/theme';

const THUMB_SIZE = 20;
const TRACK_HEIGHT = 2;

interface OpacitySliderProps {
  opacity: SharedValue<number>;
  min: number;
  max: number;
}

function clamp01(value: number): number {
  'worklet';
  return Math.min(Math.max(value, 0), 1);
}

function fractionFor(opacity: number, min: number, max: number): number {
  'worklet';
  return max === min ? 0 : clamp01((opacity - min) / (max - min));
}

/**
 * Writes the shared value from the RN responder system rather than a gesture
 * handler: the bottom bar sits above the camera preview, and a nested
 * GestureDetector there loses the touch to the preview's handlers.
 *
 * The drag offset is captured on grant so grabbing the thumb does not make it
 * jump, and responder termination is refused so a sibling view cannot steal the
 * touch mid-drag and leave the slider frozen.
 */
export function OpacitySlider({ opacity, min, max }: OpacitySliderProps) {
  const width = useSharedValue(0);
  const areaRef = useRef<ComponentRef<typeof View>>(null);
  const originX = useRef<number | null>(null);
  const dragOffset = useRef(0);
  const [percent, setPercent] = useState(() => Math.round(opacity.get() * 100));

  /**
   * Android reports `locationX` relative to whatever child sits under the
   * finger, so dragging over the thumb made it collapse to ~0 and the overlay
   * flickered to the minimum. `pageX` is absolute, so the touch position is
   * derived from the measured origin of the track instead.
   */
  const measureArea = useCallback(() => {
    areaRef.current?.measureInWindow((x, _y, measuredWidth) => {
      originX.current = x;
      if (measuredWidth > 0) {
        width.value = measuredWidth;
      }
    });
  }, [width]);

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      width.value = event.nativeEvent.layout.width;
      measureArea();
    },
    [measureArea, width],
  );

  const positionFor = useCallback(
    (event: GestureResponderEvent) => {
      const { pageX, locationX } = event.nativeEvent;
      return originX.current !== null ? pageX - originX.current : locationX;
    },
    [],
  );

  const applyPosition = useCallback(
    (x: number) => {
      const usable = width.value - THUMB_SIZE;
      const fraction = usable > 0 ? Math.min(Math.max((x - THUMB_SIZE / 2) / usable, 0), 1) : 0;
      const value = min + fraction * (max - min);
      opacity.set(value);
      return value;
    },
    [max, min, opacity, width],
  );

  const commitPercent = useCallback((value: number) => {
    const next = Math.round(value * 100);
    setPercent((previous) => (previous === next ? previous : next));
  }, []);

  const handleGrant = useCallback(
    (event: GestureResponderEvent) => {
      measureArea();
      const x = positionFor(event);
      const usable = width.value - THUMB_SIZE;
      const current = THUMB_SIZE / 2 + fractionFor(opacity.get(), min, max) * usable;
      dragOffset.current = Math.abs(x - current) <= THUMB_SIZE ? current - x : 0;
      commitPercent(applyPosition(x + dragOffset.current));
    },
    [applyPosition, commitPercent, max, measureArea, min, opacity, positionFor, width],
  );

  const handleMove = useCallback(
    (event: GestureResponderEvent) => {
      commitPercent(applyPosition(positionFor(event) + dragOffset.current));
    },
    [applyPosition, commitPercent, positionFor],
  );

  const handleRelease = useCallback(() => {
    dragOffset.current = 0;
    commitPercent(opacity.get());
  }, [commitPercent, opacity]);

  const thumbPosition = useAnimatedStyle(() => {
    const usable = width.value - THUMB_SIZE;
    return { transform: [{ translateX: fractionFor(opacity.value, min, max) * usable }] };
  });

  const fillStyle = useAnimatedStyle(() => {
    const usable = width.value - THUMB_SIZE;
    return { width: fractionFor(opacity.value, min, max) * usable };
  });

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Opacity</Text>
      <View
        ref={areaRef}
        style={styles.touchArea}
        onLayout={handleLayout}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={handleGrant}
        onResponderMove={handleMove}
        onResponderRelease={handleRelease}
        onResponderTerminate={handleRelease}
        accessible
        collapsable={false}
        accessibilityRole="adjustable"
        accessibilityLabel="Ghost opacity"
        accessibilityValue={{ min: Math.round(min * 100), max: Math.round(max * 100), now: percent, text: `${percent}%` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(event) => {
          const step = event.nativeEvent.actionName === 'increment' ? 0.05 : -0.05;
          const next = Math.min(Math.max(opacity.get() + step, min), max);
          opacity.set(next);
          commitPercent(next);
        }}
      >
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <View style={styles.track} />
          <Animated.View style={[styles.fill, fillStyle]} />
          <Animated.View style={[styles.thumb, thumbPosition]} />
        </View>
      </View>
      <Text style={styles.value}>{percent}%</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  label: { ...typography.label, color: colors.textSecondary },
  value: {
    ...typography.label,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
    minWidth: 40,
    textAlign: 'right',
  },
  touchArea: { flex: 1, minHeight: control.opacitySliderHeight },
  track: {
    position: 'absolute',
    left: THUMB_SIZE / 2,
    right: THUMB_SIZE / 2,
    top: '50%',
    height: TRACK_HEIGHT,
    backgroundColor: colors.border,
  },
  fill: {
    position: 'absolute',
    left: THUMB_SIZE / 2,
    top: '50%',
    height: TRACK_HEIGHT,
    backgroundColor: colors.accent,
  },
  thumb: {
    position: 'absolute',
    left: (THUMB_SIZE - 6) / 2,
    top: '50%',
    marginTop: -9,
    width: 6,
    height: 20,
    borderRadius: 1,
    backgroundColor: colors.accent,
  },
});
