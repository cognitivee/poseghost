import type { ImageSourcePropType } from 'react-native';

export type SampleId =
  | 'standing-contrapposto'
  | 'walking-stride'
  | 'arms-raised'
  | 'half-body-portrait';

export interface SamplePose {
  readonly id: SampleId;
  readonly label: string;
  readonly aspectRatio: number;
  readonly source: ImageSourcePropType;
}

const SAMPLE_WIDTH = 1080;
const SAMPLE_HEIGHT = 1350;
const SAMPLE_ASPECT_RATIO = SAMPLE_WIDTH / SAMPLE_HEIGHT;

/**
 * Bundled poses so a fresh clone can exercise the overlay without hunting for
 * Pinterest references. Regenerate them with `npm run assets`.
 */
export const SAMPLE_POSES: readonly SamplePose[] = [
  {
    id: 'standing-contrapposto',
    label: 'Weight shift',
    aspectRatio: SAMPLE_ASPECT_RATIO,
    source: require('../../assets/samples/standing-contrapposto.png'),
  },
  {
    id: 'walking-stride',
    label: 'Mid-stride',
    aspectRatio: SAMPLE_ASPECT_RATIO,
    source: require('../../assets/samples/walking-stride.png'),
  },
  {
    id: 'arms-raised',
    label: 'Overhead reach',
    aspectRatio: SAMPLE_ASPECT_RATIO,
    source: require('../../assets/samples/arms-raised.png'),
  },
  {
    id: 'half-body-portrait',
    label: 'Hand to collar',
    aspectRatio: SAMPLE_ASPECT_RATIO,
    source: require('../../assets/samples/half-body-portrait.png'),
  },
];

export function findSamplePose(id: SampleId): SamplePose {
  const sample = SAMPLE_POSES.find((pose) => pose.id === id);

  if (!sample) {
    throw new Error(`Unknown sample pose: ${id}`);
  }

  return sample;
}
