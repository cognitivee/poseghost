import { useIsFocused } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeIn, FadeInDown, FadeOutDown, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Camera } from 'react-native-vision-camera';
import { Lock } from 'phosphor-react-native';

import { CameraControls } from '@/components/CameraControls';
import { GhostOverlay, type OverlayTransformValues } from '@/components/GhostOverlay';
import { GridOverlay } from '@/components/GridOverlay';
import { TopToolbar } from '@/components/TopToolbar';
import { useProCamera } from '@/hooks/useProCamera';
import { colors, overlay as overlayTokens, radii, spacing, typography } from '@/theme';
import type { CameraFacing, FlashMode, OverlayTransform } from '@/types/camera';
import type { RootStackParamList } from '@/types/navigation';

type CameraScreenProps = NativeStackScreenProps<RootStackParamList, 'Camera'>;

const FLASH_ORDER: readonly FlashMode[] = ['off', 'auto', 'on'];

export function CameraScreen({ route, navigation }: CameraScreenProps) {
  const { reference } = route.params;
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();

  const [facing, setFacing] = useState<CameraFacing>('back');
  const [flash, setFlash] = useState<FlashMode>('off');
  const [hdrEnabled, setHdrEnabled] = useState(false);
  const [gridEnabled, setGridEnabled] = useState(true);
  const [locked, setLocked] = useState(false);
  const [mirrored, setMirrored] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [nativeCameraBusy, setNativeCameraBusy] = useState(false);
  const [topBarHeight, setTopBarHeight] = useState(0);
  const [bottomBarHeight, setBottomBarHeight] = useState(0);

  const opacity = useSharedValue<number>(overlayTokens.defaultOpacity);
  const overlayTranslateX = useSharedValue(0);
  const overlayTranslateY = useSharedValue(0);
  const overlayScale = useSharedValue(1);
  const overlayRotation = useSharedValue(0);
  const overlayTransform: OverlayTransformValues = {
    translateX: overlayTranslateX,
    translateY: overlayTranslateY,
    scale: overlayScale,
    rotation: overlayRotation,
  };
  const camera = useProCamera({
    facing,
    flash,
    hdrEnabled,
    isActive: isFocused,
  });

  const zoomOrigin = useSharedValue(1);
  const { canRequestPermission, hasPermission, requestPermission } = camera;

  const getOverlayTransform = useCallback(
    (): OverlayTransform => ({
      translateX: overlayTranslateX.value,
      translateY: overlayTranslateY.value,
      scale: overlayScale.value,
      rotation: overlayRotation.value,
    }),
    [overlayRotation, overlayScale, overlayTranslateX, overlayTranslateY],
  );

  useEffect(() => {
    if (isFocused && !hasPermission && canRequestPermission) {
      void requestPermission();
    }
  }, [canRequestPermission, hasPermission, isFocused, requestPermission]);

  const handleCapture = useCallback(async () => {
    const referenceTransform = getOverlayTransform();
    const referenceMirrored = mirrored;

    try {
      const capture = await camera.capture();
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      navigation.navigate('Compare', {
        reference,
        capture,
        referenceTransform,
        referenceMirrored,
      });
    } catch (cause) {
      Alert.alert(
        'Shot failed',
        cause instanceof Error ? cause.message : 'The camera did not return a photo.',
      );
    }
  }, [camera, getOverlayTransform, mirrored, navigation, reference]);

  const handleNativeCamera = useCallback(async () => {
    const referenceTransform = getOverlayTransform();
    const referenceMirrored = mirrored;
    setNativeCameraBusy(true);

    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 1,
        exif: false,
      });

      if (result.canceled) return;

      const asset = result.assets[0];
      if (!asset) {
        throw new Error('The native camera returned no image.');
      }

      navigation.navigate('Compare', {
        reference,
        capture: {
          uri: asset.uri,
          width: asset.width,
          height: asset.height,
          capturedAt: Date.now(),
          mirrored: facing === 'front',
        },
        referenceTransform,
        referenceMirrored,
      });
    } catch (cause) {
      Alert.alert(
        'Native camera unavailable',
        cause instanceof Error ? cause.message : 'The system camera app could not be opened.',
      );
    } finally {
      setNativeCameraBusy(false);
    }
  }, [facing, getOverlayTransform, mirrored, navigation, reference]);

  const handleCycleFlash = useCallback(() => {
    setFlash((current) => {
      const index = FLASH_ORDER.indexOf(current);
      return FLASH_ORDER[(index + 1) % FLASH_ORDER.length] ?? 'off';
    });
  }, []);

  const handleToggleLock = useCallback(() => {
    void Haptics.selectionAsync();
    setLocked((current) => !current);
  }, []);

  const handleToggleMirror = useCallback(() => {
    setMirrored((current) => !current);
  }, []);

  const handleFlipCamera = useCallback(() => {
    setFacing((current) => (current === 'back' ? 'front' : 'back'));
  }, []);

  const handleResetOverlay = useCallback(() => {
    setResetKey((current) => current + 1);
  }, []);

  const zoomGesture = Gesture.Pinch()
    .enabled(locked)
    .onStart(() => {
      zoomOrigin.value = camera.zoom.value;
    })
    .onUpdate((event) => {
      const next = zoomOrigin.value * event.scale;
      camera.zoom.value = Math.min(Math.max(next, camera.zoomBounds.min), camera.zoomBounds.max);
    });

  return (
    <View style={styles.screen}>
      <StatusBar hidden />

      <GestureDetector gesture={zoomGesture}>
        <View style={StyleSheet.absoluteFill}>
          {camera.device ? (
            <Camera
              style={StyleSheet.absoluteFill}
              device={camera.device}
              resizeMode="cover"
              {...camera.bindings}
            />
          ) : (
            <View style={styles.loading}>
              <ActivityIndicator color={colors.accent} />
              <Text style={styles.loadingLabel}>Warming up the camera…</Text>
            </View>
          )}
        </View>
      </GestureDetector>

      <GhostOverlay
        source={{ uri: reference.uri }}
        transform={overlayTransform}
        opacity={opacity}
        locked={locked}
        mirrored={mirrored}
        resetKey={resetKey}
        topInset={topBarHeight}
        bottomInset={bottomBarHeight}
      />

      {gridEnabled ? <GridOverlay /> : null}

      <Animated.View
        entering={FadeIn.duration(480)}
        style={[styles.topBar, { paddingTop: insets.top + spacing.xs }]}
        onLayout={(event) => setTopBarHeight(event.nativeEvent.layout.height)}
      >
        <TopToolbar
          onBack={() => navigation.goBack()}
          gridEnabled={gridEnabled}
          onToggleGrid={() => setGridEnabled((current) => !current)}
          hdrEnabled={hdrEnabled}
          hdrSessionEnabled={camera.sessionHdrEnabled}
          hdrSupported={camera.hdrSupport === 'supported'}
          onToggleHdr={() => setHdrEnabled((current) => !current)}
          onNativeCamera={handleNativeCamera}
          nativeCameraBusy={nativeCameraBusy}
        />
      </Animated.View>

      {camera.error ? (
        <Pressable style={styles.errorBanner} onPress={camera.clearError}>
          <Text style={styles.errorText} numberOfLines={3}>
            {camera.error}
          </Text>
          <Text style={styles.errorDismiss}>Tap to dismiss</Text>
        </Pressable>
      ) : null}

      <Animated.View
        entering={FadeInDown.delay(140).duration(620)}
        style={[styles.bottomBar, { paddingBottom: insets.bottom + spacing.xs }]}
        onLayout={(event) => setBottomBarHeight(event.nativeEvent.layout.height)}
      >
        {locked ? (
          <Animated.View
            entering={FadeInDown.duration(320)}
            exiting={FadeOutDown.duration(220)}
            style={styles.lockPill}
          >
            <Lock size={12} weight="light" color={colors.accent} />
            <Text style={styles.lockLabel}>Overlay locked</Text>
          </Animated.View>
        ) : null}
        {camera.hasPermission ? (
          <CameraControls
            opacity={opacity}
            flash={flash}
            locked={locked}
            mirrored={mirrored}
            isCapturing={camera.isCapturing}
            isReady={camera.isReady}
            onCycleFlash={handleCycleFlash}
            onToggleLock={handleToggleLock}
            onToggleMirror={handleToggleMirror}
            onResetOverlay={handleResetOverlay}
            onFlipCamera={handleFlipCamera}
            onShutter={handleCapture}
          />
        ) : (
          <View style={styles.permissionCard}>
            <Text style={styles.permissionTitle}>Camera access is off</Text>
            <Text style={styles.permissionBody}>
              PoseGhost needs the camera to show the live preview behind your reference.
            </Text>
            <Pressable
              style={styles.permissionButton}
              onPress={() => {
                if (camera.canRequestPermission) {
                  void camera.requestPermission();
                } else {
                  void Linking.openSettings();
                }
              }}
            >
              <Text style={styles.permissionButtonLabel}>
                {camera.canRequestPermission ? 'Allow camera' : 'Open settings'}
              </Text>
            </Pressable>
          </View>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.black,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  loadingLabel: {
    ...typography.label,
    color: colors.textSecondary,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
  lockPill: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.scrimStrong,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
  },
  lockLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  errorBanner: {
    position: 'absolute',
    top: '22%',
    left: spacing.lg,
    right: spacing.lg,
    backgroundColor: colors.scrimStrong,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.danger,
    padding: spacing.md,
    gap: spacing.xxs,
  },
  errorText: {
    ...typography.label,
    color: colors.textPrimary,
  },
  errorDismiss: {
    ...typography.caption,
    color: colors.danger,
  },
  permissionCard: {
    marginHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  permissionTitle: {
    ...typography.title,
    color: colors.textPrimary,
  },
  permissionBody: {
    ...typography.body,
    color: colors.textSecondary,
  },
  permissionButton: {
    marginTop: spacing.xs,
    height: 48,
    borderRadius: radii.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permissionButtonLabel: {
    ...typography.label,
    color: colors.onAccent,
  },
});
