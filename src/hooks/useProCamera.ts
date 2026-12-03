import { useCallback, useMemo, useRef, useState } from 'react';
import { useSharedValue, type SharedValue } from 'react-native-reanimated';
import {
  CommonResolutions,
  useCameraDevice,
  useCameraPermission,
  usePhotoOutput,
  type CameraDevice,
  type CameraSessionConfig,
  type CameraProps,
  type CapturePhotoSettings,
  type Constraint,
  type Size,
} from 'react-native-vision-camera';

import type { CameraFacing, FlashMode, HdrSupport } from '@/types/camera';
import type { Capture } from '@/types/media';

const DEFAULT_PHOTO_RESOLUTION: Size = CommonResolutions.UHD_4_3;
const CAPTURE_QUALITY = 0.95;

interface UseProCameraOptions {
  facing: CameraFacing;
  flash: FlashMode;
  hdrEnabled: boolean;
  isActive: boolean;
}

type ProCameraBindings = Omit<CameraProps, 'device'>;

export interface ProCameraApi {
  device: CameraDevice | undefined;
  bindings: ProCameraBindings;
  hasPermission: boolean;
  canRequestPermission: boolean;
  requestPermission: () => Promise<boolean>;
  isReady: boolean;
  isCapturing: boolean;
  error: string | null;
  hdrSupport: HdrSupport;
  sessionHdrEnabled: boolean | null;
  targetResolution: Size;
  zoom: SharedValue<number>;
  zoomBounds: { min: number; max: number };
  capture: () => Promise<Capture>;
  clearError: () => void;
}

function pickLargestResolution(device: CameraDevice | undefined): Size {
  if (!device) return DEFAULT_PHOTO_RESOLUTION;

  const resolutions = device.getSupportedResolutions('photo');

  if (resolutions.length === 0) return DEFAULT_PHOTO_RESOLUTION;

  let largest: Size = resolutions[0] ?? DEFAULT_PHOTO_RESOLUTION;

  for (const candidate of resolutions) {
    if (candidate.width * candidate.height > largest.width * largest.height) {
      largest = candidate;
    }
  }

  return largest;
}

function toFileUri(filePath: string): string {
  return filePath.startsWith('file://') ? filePath : `file://${filePath}`;
}

/**
 * Owns everything VisionCamera needs for a still-photo workflow: permission
 * state, device and resolution negotiation, HDR constraints and capture.
 * Rendering stays in the screen so this hook has no JSX.
 */
export function useProCamera({
  facing,
  flash,
  hdrEnabled,
  isActive,
}: UseProCameraOptions): ProCameraApi {
  const permission = useCameraPermission();
  const device = useCameraDevice(facing);

  const targetResolution = useMemo(() => pickLargestResolution(device), [device]);

  const photoOutput = usePhotoOutput({
    targetResolution,
    containerFormat: 'jpeg',
    quality: CAPTURE_QUALITY,
    qualityPrioritization: 'quality',
  });

  const zoom = useSharedValue(1);
  const zoomBounds = useMemo(
    () => ({ min: device?.minZoom ?? 1, max: device?.maxZoom ?? 1 }),
    [device],
  );

  const [isReady, setIsReady] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessionHdrState, setSessionHdrState] = useState<{
    device: CameraDevice | undefined;
    requested: boolean;
    isActive: boolean;
    enabled: boolean;
  } | null>(null);
  const sessionHdrEnabled =
    sessionHdrState !== null &&
    sessionHdrState.device === device &&
    sessionHdrState.requested === hdrEnabled &&
    sessionHdrState.isActive === isActive
      ? sessionHdrState.enabled
      : null;
  const capturingRef = useRef(false);

  const hdrSupport: HdrSupport = device
    ? device.supportsPhotoHDR
      ? 'supported'
      : 'unsupported'
    : 'unknown';

  const constraints = useMemo<Constraint[]>(() => {
    const next: Constraint[] = [{ resolutionBias: photoOutput }];

    if (hdrEnabled && device?.supportsPhotoHDR) {
      next.push({ photoHDR: true });
    }

    return next;
  }, [device, hdrEnabled, photoOutput]);

  const outputs = useMemo(() => [photoOutput], [photoOutput]);

  const handleStarted = useCallback(() => {
    setIsReady(true);
    setError(null);
  }, []);

  const handleStopped = useCallback(() => {
    setIsReady(false);
  }, []);

  const handleError = useCallback((cause: Error) => {
    setIsReady(false);
    setError(cause.message);
  }, []);

  const handleSessionConfigSelected = useCallback(
    (config: CameraSessionConfig) => {
      setSessionHdrState({
        device,
        requested: hdrEnabled,
        isActive,
        enabled: config.isPhotoHDREnabled,
      });
    },
    [device, hdrEnabled, isActive],
  );

  const capture = useCallback(async (): Promise<Capture> => {
    if (!device) {
      throw new Error('No camera device is available on this phone.');
    }

    if (capturingRef.current) {
      throw new Error('A capture is already in progress.');
    }

    const settings: CapturePhotoSettings = { flashMode: flash };
    capturingRef.current = true;
    setIsCapturing(true);

    try {
      const photo = await photoOutput.capturePhotoToFile(settings, {});
      const rotated = photo.orientation === 'left' || photo.orientation === 'right';

      return {
        uri: toFileUri(photo.filePath),
        width: rotated ? photo.height : photo.width,
        height: rotated ? photo.width : photo.height,
        capturedAt: Math.round(photo.timestamp * 1000),
        mirrored: photo.isMirrored,
        mimeType: 'image/jpeg',
      };
    } catch (cause) {
      const message =
        cause instanceof Error ? cause.message : 'The camera failed to capture a photo.';
      setError(message);
      throw new Error(message, { cause });
    } finally {
      capturingRef.current = false;
      setIsCapturing(false);
    }
  }, [device, flash, photoOutput]);

  const clearError = useCallback(() => setError(null), []);

  const bindings = useMemo<ProCameraBindings>(
    () => ({
      isActive,
      outputs,
      constraints,
      zoom,
      onStarted: handleStarted,
      onStopped: handleStopped,
      onError: handleError,
      onSessionConfigSelected: handleSessionConfigSelected,
    }),
    [
      constraints,
      handleError,
      handleSessionConfigSelected,
      handleStarted,
      handleStopped,
      isActive,
      outputs,
      zoom,
    ],
  );

  return {
    device,
    bindings,
    hasPermission: permission.hasPermission,
    canRequestPermission: permission.canRequestPermission,
    requestPermission: permission.requestPermission,
    isReady,
    isCapturing,
    error,
    hdrSupport,
    sessionHdrEnabled,
    targetResolution,
    zoom,
    zoomBounds,
    capture,
    clearError,
  };
}
