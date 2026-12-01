# PoseGhost

**A pose-and-framing reference camera for people who shoot alone.**

Pick a photo you love, lay it over the live camera as a translucent ghost, line yourself up, and shoot. No account, no upload, no cloud.

![Expo SDK](https://img.shields.io/badge/Expo-SDK%2058-000?logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React%20Native-0.88-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Platforms](https://img.shields.io/badge/platforms-Android%20%7C%20iOS-3DDC84)
![License](https://img.shields.io/badge/license-MIT-E8FF5A)

---

## Why

Pinterest is full of poses you want to recreate, but a reference on a second screen does not help you frame a shot. PoseGhost puts the reference **on top of the viewfinder**, where it belongs:

- pinch, drag and rotate the guide until it matches the room;
- drop the opacity so you can still see yourself;
- lock the overlay so a stray thumb does not ruin the framing;
- shoot at the sensor's maximum photo resolution, with hardware HDR when the phone supports it.

Everything is local. The app never asks for an account and never opens a socket.

## Features

| Area | What it does |
| --- | --- |
| Reference import | Native photo picker via `expo-image-picker`, plus four bundled sample silhouettes so a fresh clone is usable immediately |
| Live overlay | `GhostOverlay` with UI-thread pan, focal pinch-zoom and two-finger rotation |
| Mirror | One-tap horizontal flip, animated as a card turn (`scaleX` timing) |
| Lock | Disables every overlay gesture and lets the pinch fall through to the camera zoom |
| Opacity | 5%–95% slider, driven by a Reanimated shared value |
| Camera | VisionCamera 5, max-resolution photo output, flash off/auto/on, front/back, rule-of-thirds grid |
| HDR | `photoHDR` constraint applied only when the device advertises support |
| Compare | Before/after slider between the reference and the capture |
| Export | Save to the system gallery (`expo-media-library`) or share (`expo-sharing`) |
| Fallback | "Native camera" button hands capture to the vendor camera app for devices with broken CameraX/Camera2 pipelines |

## Stack

| Layer | Choice | Why |
| --- | --- | --- |
| Runtime | Expo SDK 58 (RN 0.88, New Architecture only) | Managed native config with `expo prebuild`, no manual Gradle/Pod wiring |
| Camera | `react-native-vision-camera` 5.2.5 + `react-native-vision-camera-worklets` | Nitro-based CameraX/AVFoundation bridge; the worklets package is required to animate `zoom` from Reanimated |
| Gestures | `react-native-gesture-handler` 3.3 + `react-native-reanimated` 4.7 + `react-native-worklets` 0.13 | 60 fps overlay on the UI thread, no JS bridge per frame |
| Navigation | React Navigation 7 native stack | Native transitions, Android back handling, typed routes |
| Media | `expo-image-picker`, `expo-media-library`, `expo-sharing` | System picker and gallery, no custom storage layer |
| Typography | Geist + Geist Mono via `expo-font` | Grotesk display with tabular mono for metadata |
| Icons | `phosphor-react-native` (light weight) over `react-native-svg` | Hairline iconography, no filled Material glyphs |
| Styling | `StyleSheet` + semantic tokens in `src/theme` | Dark camera UI without a UI kit, double-bezel surfaces and a 3% film grain |

### A note on VisionCamera 5

Most tutorials still show the v4 API. Version 5 replaced it:

| v4 (old docs) | v5 (this repo) |
| --- | --- |
| `useCameraFormat(device, [...])` | `usePhotoOutput({ targetResolution })` + `constraints` |
| `<Camera photoHdr />` | `constraints={[{ photoHDR: true }]}` |
| `camera.takePhoto()` | `photoOutput.capturePhotoToFile(settings, callbacks)` |
| `PhotoFile.path` | `PhotoFile.filePath` — **no `file://` scheme**, normalized in `useProCamera` |
| `expo-camera`-style plugins | Permissions live in `app.json` |

VisionCamera 5 also throws `Cannot use Frame Processors` if you pass a Reanimated `SharedValue` to `zoom` without installing `react-native-vision-camera-worklets`.

## Architecture

```text
App.tsx
└── GestureHandlerRootView
    └── SafeAreaProvider
        └── NavigationContainer (dark theme)
            └── Native Stack
                ├── ImportScreen          pick gallery photo or bundled sample
                ├── CameraScreen          live preview + ghost overlay + controls
                └── CompareScreen         before/after slider, save, share

src/
├── assets/samples.ts        typed registry of bundled poses (1080×1350 PNGs)
├── components/
│   ├── BeforeAfterSlider    Reanimated clip driven by a pan gesture
│   ├── CameraControls       shutter, opacity slider, flash, mirror, lock, reset, flip
│   ├── GhostOverlay         pan + focal pinch + rotation, mirror/lock/reset
│   ├── GridOverlay          rule-of-thirds guides
│   ├── IconButton           shared toolbar button
│   ├── OpacitySlider        responder-driven slider, writes a shared value
│   └── TopToolbar           back, HDR, grid, native-camera fallback
├── hooks/useProCamera.ts    permissions, device + max resolution, HDR, capture
├── screens/                 Import, Camera, Compare
├── theme/                   palette, tokens, navigation theme
└── types/                   navigation params, media and camera domain types
```

### Data flow

1. `ImportScreen` resolves a `ReferenceImage` (`uri`, `width`, `height`, `source`, `label`).
2. `CameraScreen` passes it to `GhostOverlay` and keeps the transform state in Reanimated shared values.
3. `useProCamera` negotiates the largest photo resolution the device exposes, applies the HDR constraint when supported, and captures to a temp file.
4. `CompareScreen` receives `{ reference, capture }` as typed route params and never mutates them.

## Getting started

### Prerequisites

- Node.js 22+ (`.nvmrc` included)
- A development build — **Expo Go will not work**, VisionCamera is a native module
- Android: JDK 17–21, Android SDK 36, NDK `27.1.12297006` (`sdkmanager "platforms;android-36" "build-tools;36.0.0" "ndk;27.1.12297006"`)
- iOS: Xcode 16+, CocoaPods, a physical device for camera testing

### Install and run

```bash
npm install

# generates android/ and ios/ with the right permissions
npx expo prebuild

# build and install the dev client
npm run android
# or
npm run ios
```

Start Metro afterwards:

```bash
npm start          # expo start --dev-client
```

If you already built the app and only changed JavaScript, `npx expo start --dev-client` plus the installed dev client is enough.

### Scripts

| Command | Purpose |
| --- | --- |
| `npm start` | Metro for the development build |
| `npm run android` / `npm run ios` | Compile and install the native app |
| `npm run prebuild` | Regenerate native folders from `app.json` |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint flat config |
| `npm run assets` | Regenerate icons and sample silhouettes (Python 3 + Pillow) |

## Permissions

| Platform | Permission | Reason |
| --- | --- | --- |
| Android | `CAMERA` | Live preview and capture |
| Android 13+ | `READ_MEDIA_IMAGES` | Pick a reference / save a capture |
| iOS | `NSCameraUsageDescription` | Live preview and capture |
| iOS | `NSPhotoLibraryUsageDescription` | Pick a reference |
| iOS | `NSPhotoLibraryAddUsageDescription` | Save a capture |

Microphone is deliberately excluded: PoseGhost has no video mode.

## Verification

```bash
npm run typecheck
npm run lint
npx expo-doctor
npx expo export --platform android   # proves the JS graph and assets resolve
```

This project was verified on a Motorola Edge 60 (Android 16) with a debug dev build: max-resolution capture at 4096×3072, overlay gestures, gallery import, save and share, and the vendor-camera fallback.

## Known limitations

- **HDR is device-dependent.** The toggle is disabled when the camera device reports `supportsPhotoHDR === false`. It is implemented through the `photoHDR` constraint, not forced.
- **Multitouch cannot be driven from ADB.** Pinch and rotation were implemented against Reanimated worklets and verified by code review plus single-finger pan on hardware; test them by hand on a device.
- **Photo only.** No video, no RAW, no depth.
- **iOS is configured but untested here** — the same code path runs, but it has not been built on a Mac in this environment.

## Contributing

Ideas and pull requests are welcome. Read [CONTRIBUTING.md](./CONTRIBUTING.md) before opening one.

## License

MIT © PoseGhost contributors. Sample silhouettes and icons are generated by `scripts/generate-assets.py`, so nothing third-party ships in the repo.
