# PoseGhost

[English](README.md) · [Español](README.es.md) · [中文](README.zh.md) · [Português](README.pt.md)

**Line yourself up with any photo, then take the shot.**

PoseGhost lays a reference image on top of your live camera as a translucent guide. Pick a pose you want to copy, nudge it until it matches the room, and shoot — you keep the photo, not the guess.

No account. No upload. No cloud. The photos never leave your phone.

[**Download the APK**](releases/poseghost-0.1.0-arm64-v8a.apk) · [All downloads](releases/)

---

## Install it on your phone

1. Open the [APK link](releases/poseghost-0.1.0-arm64-v8a.apk) from your phone and download it.
2. Android will warn about installing apps from this source — allow it for your browser or file manager.
3. Open **PoseGhost** and grant camera and photo access.

That's it. It works offline from the first launch.

| | |
| --- | --- |
| Android | 7.0 or newer |
| CPU | arm64 (any phone from roughly 2019 on) |
| Size | ~47 MB |
| Account | none |

## How to use it

1. **Pick a reference.** Choose a photo from your gallery, or start with one of the four sample silhouettes that ship with the app.
2. **Place the ghost.** Drag to move it, pinch to scale it, twist with two fingers to rotate it. Tap the mirror button if you are copying a photo taken in a mirror.
3. **Tune it down.** Lower the opacity until you can see yourself behind the guide, and lock the overlay when the framing is right.
4. **Shoot.** The shutter captures at the largest resolution your sensor exposes. There is a flash cycle, a rule-of-thirds grid, front/back switching, and hardware HDR when your phone supports it.
5. **Keep it.** Compare the reference and your capture with the before/after slider, save it to the gallery, share it, or go back and retake it.

### Small things worth knowing

- If a pose is too big or too small for the room, tap **reset** instead of fighting the pinch.
- The **native camera** button hands the shot to your phone's own camera app, for devices whose camera pipeline the app cannot drive.
- Locking the overlay frees the pinch gesture for the camera zoom.

## What it does not do

- No video, no RAW, no burst.
- No cloud sync, no account, no analytics.
- Nothing is uploaded. Ever.

---

# For developers

## Stack

| Layer | Choice | Why |
| --- | --- | --- |
| Runtime | Expo SDK 58, React Native 0.88, New Architecture only | Managed native config through `expo prebuild`, no manual Gradle or Pod wiring |
| Camera | `react-native-vision-camera` 5.2.5 + `react-native-vision-camera-worklets` | Nitro-based CameraX/AVFoundation bridge; the worklets package is required to animate `zoom` from Reanimated |
| Gestures | `react-native-gesture-handler` 3.3, `react-native-reanimated` 4.7, `react-native-worklets` 0.13 | The overlay runs at 60 fps on the UI thread, no bridge hop per frame |
| Navigation | React Navigation 7 native stack | Native transitions, Android back handling, typed route params |
| Media | `expo-image-picker`, `expo-media-library`, `expo-sharing` | System picker and gallery, no custom storage layer |
| Typography | Geist + Geist Mono via `expo-font` | Grotesk display with tabular mono for metadata |
| Icons | `phosphor-react-native` (light) over `react-native-svg` | Hairline iconography instead of filled Material glyphs |
| Styling | `StyleSheet` + semantic tokens in `src/theme` | Dark camera UI without a component kit: double-bezel surfaces, 3% film grain, staggered cubic-bezier entrances |

## Features

| Area | What it does |
| --- | --- |
| Reference import | System photo picker plus four bundled sample silhouettes, so a fresh clone is usable immediately |
| Live overlay | `GhostOverlay`: pan, focal-point pinch zoom and two-finger rotation as simultaneous worklets |
| Mirror | One-tap horizontal flip, animated as a card turn (`scaleX` timing) |
| Lock | Disables every overlay gesture and lets the pinch fall through to the camera zoom |
| Opacity | 5%–95% slider writing straight into a Reanimated shared value |
| Camera | Max-resolution photo output, flash off/auto/on, front/back, rule-of-thirds grid |
| HDR | `photoHDR` constraint applied only when the device advertises support |
| Compare | Before/after reveal slider between the reference and the capture |
| Export | Save to the system gallery or share through the system sheet |
| Fallback | "Native camera" hands capture to the vendor camera app when CameraX/Camera2 misbehaves |

## Architecture

```text
App.tsx
└── GestureHandlerRootView
    └── SafeAreaProvider
        └── NavigationContainer (dark theme)
            └── Native Stack
                ├── ImportScreen          pick a gallery photo or a bundled sample
                ├── CameraScreen          live preview + ghost overlay + controls
                └── CompareScreen         before/after slider, save, share

src/
├── assets/samples.ts        typed registry of bundled poses (1080×1350 PNGs)
├── components/
│   ├── BeforeAfterSlider    Reanimated clip driven by a pan gesture
│   ├── Bezel                double-bezel card shell
│   ├── CameraControls       shutter, opacity, flash, mirror, lock, reset, flip
│   ├── GhostOverlay         pan + focal pinch + rotation, mirror/lock/reset
│   ├── GridOverlay          rule-of-thirds guides
│   ├── OpacitySlider        responder-driven slider, writes a shared value
│   └── TopToolbar           back, HDR, grid, native-camera fallback
├── hooks/useProCamera.ts    permissions, device + max resolution, HDR, capture
├── screens/                 Import, Camera, Compare
├── theme/                   palette, tokens, navigation theme
└── types/                   navigation params, media and camera domain types
```

### Data flow

1. `ImportScreen` resolves a `ReferenceImage` (`uri`, `width`, `height`, `source`, `label`).
2. `CameraScreen` hands it to `GhostOverlay` and keeps the transform in Reanimated shared values.
3. `useProCamera` negotiates the largest photo resolution the device exposes, applies the HDR constraint when supported, and captures to a temp file.
4. `CompareScreen` receives `{ reference, capture }` as typed route params and never mutates them.

## Getting started

### Prerequisites

- Node.js 22+ (`.nvmrc` included)
- A development build — **Expo Go will not work**, VisionCamera is a native module
- Android: JDK 17–21, Android SDK 36, NDK `27.1.12297006`
- iOS: Xcode 16+, CocoaPods, a physical device for camera testing

```bash
sdkmanager "platforms;android-36" "build-tools;36.0.0" "ndk;27.1.12297006"
```

### Install and run

```bash
npm install
npx expo prebuild        # generates android/ and ios/ with the right permissions
npm run android          # build and install the dev client
npm start                # Metro for the development build
```

If you already built the app and only changed JavaScript, `npm start` plus the installed dev client is enough.

### Scripts

| Command | Purpose |
| --- | --- |
| `npm start` | Metro for the development build |
| `npm run android` / `npm run ios` | Compile and install the native app |
| `npm run prebuild` | Regenerate native folders from `app.json` |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint flat config |
| `npm run assets` | Regenerate icons, grain and sample silhouettes (Python 3 + Pillow) |

### Release APK

`npm run prebuild` regenerates `android/`, and the generated `release` variant is signed with the debug keystore so it installs on any phone. To reproduce the artifact in [`releases/`](releases/):

```bash
npx expo prebuild
cd android
JAVA_HOME=/usr/lib/jvm/java-21-openjdk ./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a
```

The output lands in `android/app/build/outputs/apk/release/app-release.apk`.

## Permissions

| Platform | Permission | Reason |
| --- | --- | --- |
| Android | `CAMERA` | Live preview and capture |
| Android 13+ | `READ_MEDIA_IMAGES` | Pick a reference, save a capture |
| iOS | `NSCameraUsageDescription` | Live preview and capture |
| iOS | `NSPhotoLibraryUsageDescription` | Pick a reference |
| iOS | `NSPhotoLibraryAddUsageDescription` | Save a capture |

Microphone is deliberately excluded: PoseGhost has no video mode.

## Implementation notes

### VisionCamera 5, not 4

Most tutorials still show the v4 API, which no longer exists:

| v4 (old docs) | v5 (this repo) |
| --- | --- |
| `useCameraFormat(device, [...])` | `usePhotoOutput({ targetResolution })` + `constraints` |
| `<Camera photoHdr />` | `constraints={[{ photoHDR: true }]}` |
| `camera.takePhoto()` | `photoOutput.capturePhotoToFile(settings, callbacks)` |
| `PhotoFile.path` | `PhotoFile.filePath` — **no `file://` scheme**, normalized in `useProCamera` |

Passing a Reanimated `SharedValue` to `zoom` without `react-native-vision-camera-worklets` throws `Cannot use Frame Processors`.

### Two bugs that shaped the sliders

- **EXIF rotation.** `capturePhotoToFile` can return a landscape bitmap with `orientation: 'right'`. `useProCamera` swaps width and height so the compare frame is portrait and the reference is not letterboxed.
- **Android `locationX`.** During a drag, Android reports `locationX` relative to the child under the finger, so dragging over the thumb collapsed the opacity to the minimum and the overlay flickered. The slider now derives the position from `pageX` minus the track origin measured with `measureInWindow`.

## Verification

```bash
npm run typecheck
npm run lint
npx expo-doctor
npx expo export --platform android   # proves the JS graph and assets resolve
```

Verified on a Motorola Edge 60 (Android 16): 4096×3072 capture, overlay gestures, gallery import, opacity slider, save and share, vendor-camera fallback.

## Known limitations

- **HDR is device-dependent.** The toggle is disabled when the device reports `supportsPhotoHDR === false`; it is applied through the constraint, never forced.
- **Photo only.** No video, RAW or depth.
- **iOS is configured but untested** — the code path is shared, but it has not been built on a Mac in this environment.
- **The APK is arm64 only**, to keep the download small.

## Contributing

Ideas and pull requests are welcome. Read [CONTRIBUTING.md](./CONTRIBUTING.md) before opening one.

## License

MIT © PoseGhost contributors. Icons and sample silhouettes are generated by `scripts/generate-assets.py`, so nothing third-party ships in the repo.
