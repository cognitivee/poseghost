# Android camera diagnostics (test builds)

With camera permission granted, RawPose writes a Camera2 capability snapshot to
`RawPoseCameraNative` and session attempts, readiness, errors and timeouts to
`ReactNativeJS` with the marker `RawPoseCameraDiagnostic`. To collect only these
app messages after opening the camera, use:

```sh
adb logcat -d -s RawPoseCameraNative:I ReactNativeJS:W '*:S'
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
photo. Android HDR is disabled and marked unverified until its actual output is
validated. Rear camera labels identify selectable inputs, not optical lens types.
