import type { OverlayTransform } from './camera';

/**
 * A bitmap the app can display or upload, expressed in device-independent
 * pixels. `uri` is always a file:// URL or a bundled asset URI.
 */
export interface ImageAsset {
  readonly uri: string;
  readonly width: number;
  readonly height: number;
}

export type ReferenceSource = 'library' | 'sample' | 'native-camera';

/**
 * The picture the user wants to copy. It travels through the navigation stack
 * untouched so the compare screen can show the exact same reference later.
 */
export interface ReferenceImage extends ImageAsset {
  readonly source: ReferenceSource;
  readonly label: string;
}

/**
 * A capture produced by VisionCamera or by the native camera fallback.
 * `mirrored` is recorded at capture time because the file on disk is not
 * mirrored by VisionCamera, while the preview may have been.
 */
export interface Capture extends ImageAsset {
  readonly capturedAt: number;
  readonly mirrored: boolean;
}

/** A capture together with the reference placement used to compose the shot. */
export interface ComparisonCapture extends Capture {
  readonly referenceTransform: OverlayTransform;
  readonly referenceMirrored: boolean;
  readonly referenceViewport?: { width: number; height: number };
}
