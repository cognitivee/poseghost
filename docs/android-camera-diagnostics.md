# Android camera diagnostics (test builds)

With camera permission granted, RawPose writes a Camera2 capability snapshot to
`RawPoseCameraNative` and session attempts, readiness, errors and timeouts to
`RawPoseCameraDiagnostic`. To collect only these
app messages after opening the camera, use:

```sh
adb logcat -d -s RawPoseCameraNative:I RawPoseCameraDiagnostic:I ReactNativeJS:W '*:S'
```

The React Native tag can include other app warnings; review the output before
sharing it. Diagnostics omit error text, paths and image data. Numeric camera
IDs are preserved for correlation; other IDs are redacted as null because they
may contain vendor identifiers. Null or `unknown` means the probe could not
establish a value, not that a feature is unsupported.

`sceneHdr` reports Camera2 HDR scene mode; `extensionHdr` reports the Android
camera HDR extension (API 31+); `jpegR` reports Camera2 JPEG_R output (API 34+).
Dynamic range profiles describe stream capabilities, not photo HDR capture.
VisionCamera's `supportsPhotoHDR` reports its CameraX Ultra HDR output capability.
These are separate capabilities, and none proves that RawPose captured an HDR
photo. An advertised VisionCamera photo HDR capability can be requested for an
original JPEG; the session may decline it. A reported session setting does not
verify the pixels. Camera2 scene HDR remains unverified and is not requested:
the installed VisionCamera ImageCapture API provides no still-only request hook.
Rear camera labels identify selectable inputs, not optical lens types.
