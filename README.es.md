# PoseGhost

[English](README.md) · [Español](README.es.md) · [中文](README.zh.md) · [Português](README.pt.md)

**Alineate con cualquier foto y sacá la tuya.**

PoseGhost pone una imagen de referencia encima de la cámara en vivo, como una guía translúcida. Elegís la pose que querés copiar, la acomodás hasta que calce con la habitación y disparás: te quedás con la foto, no con la suposición.

Sin cuenta. Sin subidas. Sin nube. Las fotos nunca salen del teléfono.

[**Descargar el APK**](releases/poseghost-0.1.0-arm64-v8a.apk) · [Todas las descargas](releases/)

---

## Instalarlo en el teléfono

1. Abrí el [link del APK](releases/poseghost-0.1.0-arm64-v8a.apk) desde el teléfono y descargalo.
2. Android va a avisar que la instalación viene de una fuente desconocida — permitilo para el navegador o el gestor de archivos.
3. Abrí **PoseGhost** y dale permiso de cámara y fotos.

Listo. Funciona sin conexión desde la primera vez.

| | |
| --- | --- |
| Android | 7.0 o superior |
| CPU | arm64 (cualquier teléfono de 2019 en adelante) |
| Tamaño | ~47 MB |
| Cuenta | ninguna |

## Cómo se usa

1. **Elegí la referencia.** Una foto de la galería o una de las cuatro siluetas de ejemplo que vienen incluidas.
2. **Ubicá el fantasma.** Arrastrá para moverlo, pellizcá para escalarlo, girá con dos dedos para rotarlo. Si copiás una foto tomada frente a un espejo, tocá el botón de espejo.
3. **Bajale la opacidad.** Hasta verte detrás de la guía, y bloqueá la capa cuando el encuadre esté bien.
4. **Dispará.** El obturador captura a la máxima resolución que expone el sensor. Hay flash, grilla de tercios, cambio de cámara frontal/trasera y HDR por hardware cuando el teléfono lo soporta.
5. **Guardala.** Compará la referencia con tu captura en el slider antes/después, guardala en la galería, compartila o volvé a intentarlo.

### Detalles que conviene saber

- Si la pose queda muy grande o muy chica para la habitación, tocá **reset** en vez de pelear con el pellizco.
- El botón **cámara nativa** le pasa la toma a la app de cámara del teléfono, para equipos cuyo pipeline la app no puede manejar.
- Al bloquear la capa, el pellizco queda libre para el zoom de la cámara.

## Lo que no hace

- Ni video, ni RAW, ni ráfaga.
- Ni nube, ni cuenta, ni analíticas.
- No sube nada. Nunca.

---

# Para desarrolladores

## Stack

| Capa | Elección | Por qué |
| --- | --- | --- |
| Runtime | Expo SDK 58, React Native 0.88, solo New Architecture | Configuración nativa vía `expo prebuild`, sin Gradle ni Pods a mano |
| Cámara | `react-native-vision-camera` 5.2.5 + `react-native-vision-camera-worklets` | Puente CameraX/AVFoundation sobre Nitro; el paquete de worklets es obligatorio para animar `zoom` desde Reanimated |
| Gestos | `react-native-gesture-handler` 3.3, `react-native-reanimated` 4.7, `react-native-worklets` 0.13 | La capa corre a 60 fps en el hilo de UI, sin puente por frame |
| Navegación | React Navigation 7 native stack | Transiciones nativas, botón atrás de Android, rutas tipadas |
| Medios | `expo-image-picker`, `expo-media-library`, `expo-sharing` | Selector y galería del sistema, sin capa de almacenamiento propia |
| Tipografía | Geist + Geist Mono vía `expo-font` | Grotesca para display, mono tabular para metadata |
| Iconos | `phosphor-react-native` (light) sobre `react-native-svg` | Trazo fino en vez de glifos Material rellenos |
| Estilos | `StyleSheet` + tokens semánticos en `src/theme` | UI oscura de cámara sin kit de componentes: doble bisel, grano al 3%, entradas escalonadas con cubic-bezier |

## Funciones

| Área | Qué hace |
| --- | --- |
| Importar | Selector del sistema más cuatro siluetas incluidas, así un clon recién bajado sirve de inmediato |
| Capa en vivo | `GhostOverlay`: paneo, pellizco con punto focal y rotación a dos dedos como worklets simultáneos |
| Espejo | Volteo horizontal de un toque, animado como giro de tarjeta (`scaleX`) |
| Bloqueo | Desactiva todos los gestos de la capa y deja el pellizco para el zoom de cámara |
| Opacidad | Slider 5%–95% que escribe directo en un shared value de Reanimated |
| Cámara | Foto a máxima resolución, flash off/auto/on, frontal/trasera, grilla de tercios |
| HDR | Constraint `photoHDR` solo si el equipo declara soporte |
| Comparar | Slider antes/después entre la referencia y la captura |
| Exportar | Guardar en la galería o compartir con la hoja del sistema |
| Alternativa | **Cámara nativa** delega la toma a la app del fabricante cuando CameraX/Camera2 falla |

## Arquitectura

```text
App.tsx
└── GestureHandlerRootView
    └── SafeAreaProvider
        └── NavigationContainer (tema oscuro)
            └── Native Stack
                ├── ImportScreen          foto de galería o silueta incluida
                ├── CameraScreen          preview en vivo + capa + controles
                └── CompareScreen         slider antes/después, guardar, compartir

src/
├── assets/samples.ts        registro tipado de las poses incluidas (PNG 1080×1350)
├── components/
│   ├── BeforeAfterSlider    clip de Reanimated movido por un pan
│   ├── Bezel                shell de doble bisel
│   ├── CameraControls       obturador, opacidad, flash, espejo, bloqueo, reset
│   ├── GhostOverlay         paneo + pellizco focal + rotación
│   ├── GridOverlay          guías de tercios
│   ├── OpacitySlider        slider por responder, escribe un shared value
│   └── TopToolbar           atrás, HDR, grilla, cámara nativa
├── hooks/useProCamera.ts    permisos, dispositivo + resolución máxima, HDR, captura
├── screens/                 Import, Camera, Compare
├── theme/                   paleta, tokens, tema de navegación
└── types/                   params de navegación, tipos de media y cámara
```

### Flujo de datos

1. `ImportScreen` resuelve un `ReferenceImage` (`uri`, `width`, `height`, `source`, `label`).
2. `CameraScreen` se lo pasa a `GhostOverlay` y mantiene la transformación en shared values.
3. `useProCamera` negocia la resolución de foto más alta, aplica el constraint de HDR si corresponde y captura a un archivo temporal.
4. `CompareScreen` recibe `{ reference, capture }` como params tipados y no los muta.

## Levantarlo

### Requisitos

- Node.js 22+ (`.nvmrc` incluido)
- Build de desarrollo — **Expo Go no sirve**, VisionCamera es un módulo nativo
- Android: JDK 17–21, Android SDK 36, NDK `27.1.12297006`
- iOS: Xcode 16+, CocoaPods y un equipo físico para probar la cámara

```bash
sdkmanager "platforms;android-36" "build-tools;36.0.0" "ndk;27.1.12297006"
```

### Instalar y correr

```bash
npm install
npx expo prebuild        # genera android/ e ios/ con los permisos
npm run android          # compila e instala el dev client
npm start                # Metro para el build de desarrollo
```

Si ya compilaste y solo cambiaste JavaScript, alcanza con `npm start` y el dev client instalado.

### Scripts

| Comando | Para qué |
| --- | --- |
| `npm start` | Metro para el build de desarrollo |
| `npm run android` / `npm run ios` | Compilar e instalar la app nativa |
| `npm run prebuild` | Regenerar las carpetas nativas desde `app.json` |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint flat config |
| `npm run assets` | Regenerar iconos, grano y siluetas (Python 3 + Pillow) |

### APK de release

`npm run prebuild` regenera `android/`, y la variante `release` generada queda firmada con el keystore de debug, así que instala en cualquier teléfono. Para reproducir el artefacto de [`releases/`](releases/):

```bash
npx expo prebuild
cd android
JAVA_HOME=/usr/lib/jvm/java-21-openjdk ./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a
```

El resultado queda en `android/app/build/outputs/apk/release/app-release.apk`.

## Permisos

| Plataforma | Permiso | Para qué |
| --- | --- | --- |
| Android | `CAMERA` | Preview y captura |
| Android 13+ | `READ_MEDIA_IMAGES` | Elegir referencia, guardar captura |
| iOS | `NSCameraUsageDescription` | Preview y captura |
| iOS | `NSPhotoLibraryUsageDescription` | Elegir referencia |
| iOS | `NSPhotoLibraryAddUsageDescription` | Guardar captura |

El micrófono queda fuera a propósito: PoseGhost no graba video.

## Notas de implementación

### VisionCamera 5, no 4

Casi todos los tutoriales siguen mostrando la API v4, que ya no existe:

| v4 (docs viejas) | v5 (este repo) |
| --- | --- |
| `useCameraFormat(device, [...])` | `usePhotoOutput({ targetResolution })` + `constraints` |
| `<Camera photoHdr />` | `constraints={[{ photoHDR: true }]}` |
| `camera.takePhoto()` | `photoOutput.capturePhotoToFile(settings, callbacks)` |
| `PhotoFile.path` | `PhotoFile.filePath` — **sin esquema `file://`**, normalizado en `useProCamera` |

Pasar un `SharedValue` de Reanimated a `zoom` sin `react-native-vision-camera-worklets` lanza `Cannot use Frame Processors`.

### Dos bugs que definieron los sliders

- **Rotación EXIF.** `capturePhotoToFile` puede devolver un bitmap horizontal con `orientation: 'right'`. `useProCamera` intercambia ancho y alto para que el marco sea vertical y la referencia no quede con barras.
- **`locationX` en Android.** Durante un arrastre, Android informa `locationX` relativo al hijo que está bajo el dedo; al pasar sobre el thumb la opacidad se iba al mínimo y la capa parpadeaba. Ahora la posición sale de `pageX` menos el origen de la pista medido con `measureInWindow`.

## Verificación

```bash
npm run typecheck
npm run lint
npx expo-doctor
npx expo export --platform android   # comprueba que el grafo JS y los assets resuelven
```

Probado en un Motorola Edge 60 (Android 16): captura 4096×3072, gestos de la capa, import desde galería, slider de opacidad, guardar y compartir, cámara nativa.

## Limitaciones conocidas

- **El HDR depende del equipo.** El toggle se desactiva cuando el dispositivo informa `supportsPhotoHDR === false`; se aplica por constraint, nunca a la fuerza.
- **Solo foto.** Sin video, RAW ni profundidad.
- **iOS está configurado pero sin probar** — comparte el código, pero no se compiló en una Mac en este entorno.
- **El APK es solo arm64**, para que la descarga no pese de más.

## Contribuir

Las ideas y los PR son bienvenidos. Leé [CONTRIBUTING.md](./CONTRIBUTING.md) antes de abrir uno.

## Licencia

MIT © PoseGhost contributors. Los iconos y las siluetas se generan con `scripts/generate-assets.py`, así que el repo no incluye material de terceros.
