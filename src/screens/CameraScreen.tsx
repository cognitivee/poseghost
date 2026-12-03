import { useIsFocused } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Camera, useCameraDevice, useCameraDevices } from 'react-native-vision-camera';

import { CameraControls } from '@/components/CameraControls';
import { FilmPreview } from '@/components/FilmPreview';
import { GhostOverlay } from '@/components/GhostOverlay';
import { GridOverlay } from '@/components/GridOverlay';
import { LensSelector } from '@/components/LensSelector';
import { RecipeStrip } from '@/components/RecipeStrip';
import type { RecipeId } from '@/film/recipes';
import { exportFilm } from '@/film/exportFilm';
import { TopToolbar } from '@/components/TopToolbar';
import { useProCamera } from '@/hooks/useProCamera';
import { colors, overlay as overlayTokens, spacing, typography } from '@/theme';
import type { CameraFacing, FlashMode, OverlayTransform } from '@/types/camera';
import type { ComparisonCapture } from '@/types/media';
import type { RootStackParamList } from '@/types/navigation';
import { getRearLenses, isLogicalLens, resolveLens } from '@/utils/cameraLenses';

type CameraScreenProps = NativeStackScreenProps<RootStackParamList, 'Camera'>;

const FLASH_ORDER: readonly FlashMode[] = ['off', 'auto', 'on'];

export function CameraScreen({ route, navigation }: CameraScreenProps) {
  const { reference } = route.params;
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();

  const [recipe, setRecipe] = useState<RecipeId>('original');
  const [facing, setFacing] = useState<CameraFacing>('back');
  const [rearId, setRearId] = useState<string>();
  const [unavailable, setUnavailable] = useState<ReadonlySet<string>>(() => new Set());
  const [flash, setFlash] = useState<FlashMode>('off');
  const [hdrEnabled, setHdrEnabled] = useState(false);
  const [gridEnabled, setGridEnabled] = useState(true);
  const [locked, setLocked] = useState(false);
  const [mirrored, setMirrored] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [nativeCameraBusy, setNativeCameraBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [nativePreview, setNativePreview] = useState(false);
  const busy = useRef(false);
  const liveFilm = recipe !== 'original' && !nativePreview;
  const useNativePreview = useCallback(() => setNativePreview(true), []);
  const devices = useCameraDevices();
  const defaultRear = useCameraDevice('back');
  const defaultFront = useCameraDevice('front');
  const rear = getRearLenses(devices, defaultRear, unavailable);
  const front =
    defaultFront && !unavailable.has(defaultFront.id)
      ? defaultFront
      : devices.find(
          (candidate) => candidate.position === 'front' && !unavailable.has(candidate.id),
        );
  const device = resolveLens(rear, front, facing, rearId);
  const handleSessionError = useCallback(
    (failedDevice: NonNullable<typeof device>) => {
      if (liveFilm) return;
      setUnavailable((current) => {
        if (current.has(failedDevice.id)) return current;
        const next = new Set([...current, failedDevice.id]);
        const hasFront =
          (front && !next.has(front.id)) ||
          devices.some((candidate) => candidate.position === 'front' && !next.has(candidate.id));
        return hasFront || getRearLenses(devices, defaultRear, next).defaultDevice ? next : current;
      });
    },
    [defaultRear, devices, front, liveFilm],
  );

  const opacity = useSharedValue<number>(overlayTokens.defaultOpacity);
  const referenceTransform = useSharedValue<OverlayTransform>({
    translateX: 0,
    translateY: 0,
    scale: 1,
    rotation: 0,
  });
  const camera = useProCamera({
    device,
    liveFilm,
    onSessionError: handleSessionError,
    flash,
    hdrEnabled,
    isActive: isFocused && !nativeCameraBusy,
  });

  const [referenceViewport, setReferenceViewport] = useState({ width: 0, height: 0 });

  const zoomOrigin = useSharedValue(1);
  const { canRequestPermission, hasPermission, requestPermission } = camera;

  useEffect(() => {
    if (isFocused && !hasPermission && canRequestPermission) {
      void requestPermission();
    }
  }, [canRequestPermission, hasPermission, isFocused, requestPermission]);

  const handleCapture = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setPhotoBusy(true);
    const transformAtShutter = referenceTransform.value;
    const mirroredAtShutter = mirrored;

    try {
      let photo = await camera.capture();
      if (recipe !== 'original') {
        try {
          if (camera.sessionHdrEnabled !== false) {
            throw new Error('The camera did not confirm an SDR capture session.');
          }
          photo = await exportFilm(photo, recipe);
        } catch (cause) {
          Alert.alert(
            'Original photo retained',
            cause instanceof Error ? cause.message : 'The film JPEG could not be rendered.',
          );
        }
      }
      const capture: ComparisonCapture = {
        ...photo,
        referenceTransform: transformAtShutter,
        referenceMirrored: mirroredAtShutter,
        referenceViewport,
      };
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      if (navigation.isFocused()) navigation.navigate('Compare', { reference, capture });
    } catch (cause) {
      Alert.alert(
        'Shot failed',
        cause instanceof Error ? cause.message : 'The camera did not return a photo.',
      );
    } finally {
      busy.current = false;
      setPhotoBusy(false);
    }
  }, [camera, mirrored, navigation, recipe, reference, referenceTransform, referenceViewport]);

  const handleNativeCamera = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    const transformAtShutter = referenceTransform.value;
    const mirroredAtShutter = mirrored;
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
          mirrored: null,
          mimeType: asset.mimeType,
          referenceTransform: transformAtShutter,
          referenceMirrored: mirroredAtShutter,
        },
      });
    } catch (cause) {
      Alert.alert(
        'Native camera unavailable',
        cause instanceof Error ? cause.message : 'The system camera app could not be opened.',
      );
    } finally {
      busy.current = false;
      setNativeCameraBusy(false);
    }
  }, [mirrored, navigation, reference, referenceTransform]);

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
    if (busy.current) return;
    const next = device?.position === 'front' ? rear.defaultDevice : front;
    if (!next) return;
    setFacing(next.position === 'front' ? 'front' : 'back');
  }, [device?.position, front, rear.defaultDevice]);

  const selectLens = (id: string) => {
    if (busy.current || device?.id === id) return;
    const next = rear.options.find((option) => option.device.id === id)?.device;
    if (!next) return;
    setRearId(id);
    setFacing('back');
  };

  const handleResetOverlay = useCallback(() => {
    setResetKey((current) => current + 1);
  }, []);

  const zoomGesture = Gesture.Pinch()
    .enabled(camera.isReady && (!reference || locked))
    .onStart(() => {
      zoomOrigin.value = camera.zoom.value;
    })
    .onUpdate((event) => {
      const next = zoomOrigin.value * event.scale;
      camera.zoom.value = Math.min(Math.max(next, camera.zoomBounds.min), camera.zoomBounds.max);
    });

  return (
    <View style={[styles.screen, { paddingLeft: insets.left, paddingRight: insets.right }]}>
      <StatusBar style="light" hidden={false} />

      <View style={{ paddingTop: insets.top }}>
        <TopToolbar
          onBack={() => navigation.goBack()}
          gridEnabled={gridEnabled}
          onToggleGrid={() => setGridEnabled((current) => !current)}
          hdrEnabled={camera.sessionHdrEnabled === true}
          hdrRequested={hdrEnabled}
          hdrPending={
            hdrEnabled && camera.hdrSupport === 'supported' && camera.sessionHdrEnabled === null
          }
          hdrSupported={recipe === 'original' && camera.hdrSupport === 'supported'}
          onToggleHdr={() => setHdrEnabled((current) => !current)}
          onNativeCamera={handleNativeCamera}
          nativeCameraBusy={nativeCameraBusy}
        />
      </View>

      <View
        style={styles.preview}
        onLayout={({
          nativeEvent: {
            layout: { width, height },
          },
        }) => {
          setReferenceViewport({ width, height });
        }}
      >
        <GestureDetector gesture={zoomGesture}>
          <View style={StyleSheet.absoluteFill}>
            {camera.device && hasPermission ? (
              liveFilm ? (
                <FilmPreview
                  key={camera.device.id}
                  recipe={recipe}
                  device={camera.device}
                  {...camera.bindings}
                  onPreviewFailure={useNativePreview}
                />
              ) : (
                <Camera
                  key={camera.device.id}
                  style={StyleSheet.absoluteFill}
                  device={camera.device}
                  resizeMode="cover"
                  {...camera.bindings}
                />
              )
            ) : hasPermission ? (
              <View style={styles.loading}>
                <ActivityIndicator color={colors.accent} />
                <Text style={styles.loadingLabel}>Starting camera…</Text>
              </View>
            ) : null}
          </View>
        </GestureDetector>

        {reference ? (
          <GhostOverlay
            source={{ uri: reference.uri }}
            opacity={opacity}
            transform={referenceTransform}
            locked={locked}
            mirrored={mirrored}
            resetKey={resetKey}
          />
        ) : null}

        {hasPermission && gridEnabled ? <GridOverlay /> : null}

        {camera.error ? (
          <Pressable
            accessibilityRole="button"
            style={styles.errorBanner}
            onPress={camera.clearError}
          >
            <Text style={styles.errorText} numberOfLines={3}>
              {camera.error}
            </Text>
            <Text style={styles.errorDismiss}>Tap to dismiss</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={{ paddingBottom: insets.bottom }}>
        {camera.hasPermission ? (
          <>
            {device?.position === 'back' ? (
              <LensSelector
                options={rear.options.map(({ device: lens, label }) => ({ id: lens.id, label }))}
                selectedId={device.id}
                disabled={photoBusy || nativeCameraBusy || (!camera.isReady && !camera.error)}
                onSelect={selectLens}
              />
            ) : null}
            <RecipeStrip
              selected={recipe}
              disabled={photoBusy || nativeCameraBusy}
              nativePreview={nativePreview}
              direct={!reference}
              cameraLabel={
                device?.position === 'front'
                  ? 'Front'
                  : rear.options.length > 1
                    ? undefined
                    : device && isLogicalLens(device)
                      ? 'Rear auto'
                      : rear.options[0]?.label
              }
              onUseNativePreview={useNativePreview}
              onSelect={(selected) => {
                if (selected !== 'original') setHdrEnabled(false);
                setRecipe(selected);
              }}
            />
            <CameraControls
              hasReference={Boolean(reference)}
              opacity={opacity}
              flash={flash}
              flashAvailable={camera.device?.hasFlash === true}
              flipAvailable={Boolean(front && rear.defaultDevice)}
              locked={locked}
              mirrored={mirrored}
              isCapturing={photoBusy || camera.isCapturing}
              isReady={camera.isReady && !nativeCameraBusy}
              onCycleFlash={handleCycleFlash}
              onToggleLock={handleToggleLock}
              onToggleMirror={handleToggleMirror}
              onResetOverlay={handleResetOverlay}
              onFlipCamera={handleFlipCamera}
              onShutter={handleCapture}
            />
          </>
        ) : (
          <View style={styles.permissionCard}>
            <Text style={styles.permissionTitle}>Camera access is off</Text>
            <Text style={styles.permissionBody}>
              Truegrain needs camera access to show the viewfinder and take photos.
            </Text>
            <Pressable
              accessibilityRole="button"
              style={({ pressed }) => [styles.permissionButton, pressed && styles.pressed]}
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
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  preview: { flex: 1, overflow: 'hidden', backgroundColor: colors.black },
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
  errorBanner: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.lg,
    right: spacing.lg,
    backgroundColor: colors.scrimStrong,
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
    padding: spacing.lg,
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
    minHeight: 48,
    backgroundColor: colors.textPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.65 },
  permissionButtonLabel: {
    ...typography.label,
    color: colors.ink,
  },
});
