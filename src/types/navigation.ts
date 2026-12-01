import type { OverlayTransform } from './camera';
import type { Capture, ReferenceImage } from './media';

export type RootStackParamList = {
  Import: undefined;
  Camera: { reference: ReferenceImage };
  Compare: {
    reference: ReferenceImage;
    capture: Capture;
    referenceTransform: OverlayTransform;
    referenceMirrored: boolean;
  };
};

export type RootScreenName = keyof RootStackParamList;

declare global {
  // React Navigation reads this augmentation to type `useNavigation()`.
  namespace ReactNavigation {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface RootParamList extends RootStackParamList {}
  }
}
