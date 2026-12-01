# PoseGhost

[English](README.md) · [Español](README.es.md) · [中文](README.zh.md) · [Português](README.pt.md)

**照着喜欢的照片，拍出你自己的那一张。**

PoseGhost 把一张参考图半透明地叠在实时相机画面上。选好想复刻的姿势，把它挪到和房间对得上，然后按下快门：你得到的是照片，不是大概。

没有账号，不上传，不联网。照片始终留在手机里。

[**下载 APK**](releases/poseghost-0.1.0-arm64-v8a.apk) · [所有版本](releases/)

---

## 安装到手机

1. 在手机上打开 [APK 链接](releases/poseghost-0.1.0-arm64-v8a.apk) 下载。
2. Android 会提示“未知来源”，请给你的浏览器或文件管理器授权。
3. 打开 **PoseGhost**，允许相机和照片权限。

完成。第一次启动就能离线使用。

| | |
| --- | --- |
| Android | 7.0 及以上 |
| CPU | arm64（大致 2019 年之后的手机） |
| 体积 | 约 47 MB |
| 账号 | 不需要 |

## 怎么用

1. **选参考图。** 从相册挑一张，或者用内置的四个人像剪影。
2. **摆放幽灵层。** 拖动移动，双指捏合缩放，双指旋转调整角度。如果参考照是对着镜子拍的，点一下镜像按钮。
3. **调低不透明度。** 降到能看见自己为止；构图合适后锁定叠加层。
4. **拍摄。** 快门会按传感器支持的最大分辨率出片。有闪光灯、三分构图线、前后摄切换，手机支持时还有硬件 HDR。
5. **保存。** 用前后对比滑块检查参考图和成片，存进相册、分享，或返回重拍。

### 几个小提示

- 如果姿势相对房间太大或太小，点 **重置**，比反复捏合更快。
- **系统相机** 按钮会把拍摄交给手机自带的相机应用，用于本应用驱动不了的机型。
- 锁定叠加层后，双指手势会交给相机变焦。

## 它不做什么

- 不拍视频，不支持 RAW 和连拍。
- 没有云同步、没有账号、没有统计 SDK。
- 不上传任何东西，永远不。

---

# 开发者文档

## 技术栈

| 层 | 选择 | 原因 |
| --- | --- | --- |
| 运行时 | Expo SDK 58、React Native 0.88，仅新架构 | 通过 `expo prebuild` 管理原生配置，不手写 Gradle 或 Pods |
| 相机 | `react-native-vision-camera` 5.2.5 + `react-native-vision-camera-worklets` | 基于 Nitro 的 CameraX/AVFoundation 桥接；用 Reanimated 动画 `zoom` 必须装 worklets 包 |
| 手势 | `react-native-gesture-handler` 3.3、`react-native-reanimated` 4.7、`react-native-worklets` 0.13 | 叠加层在 UI 线程跑满 60 fps，逐帧不过桥 |
| 导航 | React Navigation 7 native stack | 原生转场、Android 返回键、类型化路由 |
| 媒体 | `expo-image-picker`、`expo-media-library`、`expo-sharing` | 系统选择器和相册，不自己维护存储层 |
| 字体 | Geist + Geist Mono，经 `expo-font` 加载 | 大标题用 Grotesk，元数据用等宽数字 |
| 图标 | `phosphor-react-native`（light）基于 `react-native-svg` | 细线条图标，不用实心 Material 字形 |
| 样式 | `StyleSheet` + `src/theme` 语义令牌 | 不依赖组件库的暗色相机 UI：双层边框、3% 胶片颗粒、cubic-bezier 阶梯入场 |

## 功能

| 模块 | 作用 |
| --- | --- |
| 参考图导入 | 系统相册选择器，外加四个内置剪影，克隆下来就能用 |
| 实时叠加层 | `GhostOverlay`：平移、以焦点为中心的捏合缩放、双指旋转，全部是并行 worklet |
| 镜像 | 一键水平翻转，按卡片翻面（`scaleX`）做动画 |
| 锁定 | 关闭叠加层全部手势，把捏合让给相机变焦 |
| 不透明度 | 5%–95% 滑块，直接写入 Reanimated shared value |
| 相机 | 最大分辨率拍照、闪光灯 关/自动/开、前后摄、三分线 |
| HDR | 仅在设备声明支持时应用 `photoHDR` constraint |
| 对比 | 参考图与成片的前后揭幕滑块 |
| 导出 | 存入系统相册，或走系统分享面板 |
| 兜底 | **系统相机** 在 CameraX/Camera2 异常时把拍摄交给厂商相机 |

## 架构

```text
App.tsx
└── GestureHandlerRootView
    └── SafeAreaProvider
        └── NavigationContainer（暗色主题）
            └── Native Stack
                ├── ImportScreen          相册照片或内置剪影
                ├── CameraScreen          实时预览 + 叠加层 + 控件
                └── CompareScreen         前后对比、保存、分享

src/
├── assets/samples.ts        内置姿势的类型化注册表（1080×1350 PNG）
├── components/
│   ├── BeforeAfterSlider    pan 手势驱动的 Reanimated 裁切
│   ├── Bezel                双层边框卡片外壳
│   ├── CameraControls       快门、不透明度、闪光灯、镜像、锁定、重置
│   ├── GhostOverlay         平移 + 焦点捏合 + 旋转
│   ├── GridOverlay          三分构图线
│   ├── OpacitySlider        responder 驱动的滑块，写入 shared value
│   └── TopToolbar           返回、HDR、构图线、系统相机
├── hooks/useProCamera.ts    权限、设备与最大分辨率、HDR、拍照
├── screens/                 Import、Camera、Compare
├── theme/                   调色板、令牌、导航主题
└── types/                   导航参数、媒体与相机领域类型
```

### 数据流

1. `ImportScreen` 产出 `ReferenceImage`（`uri`、`width`、`height`、`source`、`label`）。
2. `CameraScreen` 交给 `GhostOverlay`，变换状态保存在 Reanimated shared value 里。
3. `useProCamera` 协商设备支持的最大拍照分辨率，按需加上 HDR constraint，拍到临时文件。
4. `CompareScreen` 以类型化路由参数接收 `{ reference, capture }`，不做修改。

## 本地开发

### 前置条件

- Node.js 22+（仓库含 `.nvmrc`）
- 开发版构建 —— **Expo Go 用不了**，VisionCamera 是原生模块
- Android：JDK 17–21、Android SDK 36、NDK `27.1.12297006`
- iOS：Xcode 16+、CocoaPods，以及一台真机测相机

```bash
sdkmanager "platforms;android-36" "build-tools;36.0.0" "ndk;27.1.12297006"
```

### 安装与运行

```bash
npm install
npx expo prebuild        # 生成带权限的 android/ 和 ios/
npm run android          # 编译并安装 dev client
npm start                # 为开发版启动 Metro
```

已经构建过、只改了 JS 的话，`npm start` 加上已安装的 dev client 就够了。

### 脚本

| 命令 | 用途 |
| --- | --- |
| `npm start` | 开发版 Metro |
| `npm run android` / `npm run ios` | 编译并安装原生应用 |
| `npm run prebuild` | 从 `app.json` 重新生成原生目录 |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint flat config |
| `npm run assets` | 重新生成图标、颗粒和剪影（Python 3 + Pillow） |

### Release APK

`npm run prebuild` 会重新生成 `android/`，生成的 `release` 变体使用 debug keystore 签名，所以任何手机都能装。要复现 [`releases/`](releases/) 里的产物：

```bash
npx expo prebuild
cd android
JAVA_HOME=/usr/lib/jvm/java-21-openjdk ./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a
```

输出在 `android/app/build/outputs/apk/release/app-release.apk`。

## 权限

| 平台 | 权限 | 用途 |
| --- | --- | --- |
| Android | `CAMERA` | 实时预览与拍照 |
| Android 13+ | `READ_MEDIA_IMAGES` | 选择参考图、保存成片 |
| iOS | `NSCameraUsageDescription` | 实时预览与拍照 |
| iOS | `NSPhotoLibraryUsageDescription` | 选择参考图 |
| iOS | `NSPhotoLibraryAddUsageDescription` | 保存成片 |

故意不申请麦克风：PoseGhost 没有视频功能。

## 实现笔记

### 是 VisionCamera 5，不是 4

网上教程大多还在写已经不存在的 v4 API：

| v4（旧文档） | v5（本仓库） |
| --- | --- |
| `useCameraFormat(device, [...])` | `usePhotoOutput({ targetResolution })` + `constraints` |
| `<Camera photoHdr />` | `constraints={[{ photoHDR: true }]}` |
| `camera.takePhoto()` | `photoOutput.capturePhotoToFile(settings, callbacks)` |
| `PhotoFile.path` | `PhotoFile.filePath` —— **没有 `file://` 前缀**，在 `useProCamera` 里归一化 |

把 Reanimated 的 `SharedValue` 传给 `zoom` 而没装 `react-native-vision-camera-worklets`，会抛 `Cannot use Frame Processors`。

### 两个滑块相关的坑

- **EXIF 旋转。** `capturePhotoToFile` 可能返回 `orientation: 'right'` 的横向位图。`useProCamera` 交换宽高，让对比框保持竖向，参考图不再加黑边。
- **Android 的 `locationX`。** 拖动时 Android 报告的 `locationX` 是相对手指下方子视图的，手滑过滑块圆点时数值掉到 0 附近，叠加层就闪。现在位置来自 `pageX` 减去用 `measureInWindow` 量出的轨道原点。

## 验证

```bash
npm run typecheck
npm run lint
npx expo-doctor
npx expo export --platform android   # 验证 JS 依赖图和资源都能解析
```

在 Motorola Edge 60（Android 16）上验证：4096×3072 拍照、叠加层手势、相册导入、不透明度滑块、保存与分享、系统相机兜底。

## 已知限制

- **HDR 取决于设备。** 设备报告 `supportsPhotoHDR === false` 时开关会置灰；只用 constraint 应用，绝不强制。
- **只做照片。** 没有视频、RAW 或景深。
- **iOS 已配置但未验证** —— 代码共用，但本环境没有 Mac 编译过。
- **APK 只有 arm64**，为了控制下载体积。

## 参与贡献

欢迎提想法和 PR。开之前先读 [CONTRIBUTING.md](./CONTRIBUTING.md)。

## 许可

MIT © PoseGhost contributors。图标和剪影由 `scripts/generate-assets.py` 生成，仓库里没有第三方素材。
