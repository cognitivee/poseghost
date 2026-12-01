export type FlashMode = 'off' | 'on' | 'auto';

export type CameraFacing = 'back' | 'front';

/**
 * Photo HDR depends on the device, the selected lens and the negotiated
 * session config, so the UI only offers the toggle once support is known.
 */
export type HdrSupport = 'unknown' | 'supported' | 'unsupported';

/**
 * Geometry applied to the ghost overlay. Translation is normalized to the
 * overlay viewport (a fraction of its width/height), so the same placement can
 * be reproduced in the comparison frame.
 */
export interface OverlayTransform {
  translateX: number;
  translateY: number;
  scale: number;
  rotation: number;
}

/**
 * Mirroring is not part of `OverlayTransform` because it flips the image
 * rather than placing it inside the preview.
 */
export interface OverlayState {
  opacity: number;
  mirrored: boolean;
  locked: boolean;
}
