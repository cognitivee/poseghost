# PoseGhost

[English](README.md) · [Español](README.es.md) · [中文](README.zh.md) · [Português](README.pt.md)

**Alinhe-se com qualquer foto e faça a sua.**

O PoseGhost coloca uma imagem de referência sobre a câmera ao vivo, como um guia translúcido. Escolha a pose que quer copiar, ajuste até bater com o ambiente e dispare: você fica com a foto, não com o chute.

Sem conta. Sem upload. Sem nuvem. As fotos nunca saem do celular.

[**Baixar o APK**](releases/poseghost-0.1.0-arm64-v8a.apk) · [Todas as versões](releases/)

---

## Instalar no celular

1. Abra o [link do APK](releases/poseghost-0.1.0-arm64-v8a.apk) pelo celular e baixe.
2. O Android vai avisar sobre instalação de fonte desconhecida — permita para o navegador ou gerenciador de arquivos.
3. Abra o **PoseGhost** e autorize câmera e fotos.

Pronto. Funciona offline desde a primeira abertura.

| | |
| --- | --- |
| Android | 7.0 ou superior |
| CPU | arm64 (qualquer celular de 2019 para cá) |
| Tamanho | ~47 MB |
| Conta | nenhuma |

## Como usar

1. **Escolha a referência.** Uma foto da galeria ou uma das quatro silhuetas que vêm no app.
2. **Posicione o fantasma.** Arraste para mover, faça pinça para escalar, gire com dois dedos para rotacionar. Se estiver copiando uma foto tirada no espelho, toque no botão de espelhar.
3. **Baixe a opacidade.** Até conseguir se ver atrás do guia; trave a camada quando o enquadramento estiver certo.
4. **Dispare.** O obturador captura na maior resolução que o sensor expõe. Tem flash, grade de terços, troca frontal/traseira e HDR por hardware quando o aparelho suporta.
5. **Guarde.** Compare a referência com a captura no controle antes/depois, salve na galeria, compartilhe ou volte para refazer.

### Detalhes que valem saber

- Se a pose ficar grande ou pequena demais para o ambiente, toque em **reset** em vez de brigar com a pinça.
- O botão **câmera nativa** entrega a foto para o app de câmera do fabricante, para aparelhos cujo pipeline o app não consegue controlar.
- Com a camada travada, a pinça fica livre para o zoom da câmera.

## O que ele não faz

- Sem vídeo, sem RAW, sem rajada.
- Sem nuvem, sem conta, sem analytics.
- Não envia nada. Nunca.

---

# Para desenvolvedores

## Stack

| Camada | Escolha | Por quê |
| --- | --- | --- |
| Runtime | Expo SDK 58, React Native 0.88, apenas New Architecture | Configuração nativa via `expo prebuild`, sem Gradle ou Pods na mão |
| Câmera | `react-native-vision-camera` 5.2.5 + `react-native-vision-camera-worklets` | Ponte CameraX/AVFoundation sobre Nitro; o pacote de worklets é obrigatório para animar `zoom` pelo Reanimated |
| Gestos | `react-native-gesture-handler` 3.3, `react-native-reanimated` 4.7, `react-native-worklets` 0.13 | A camada roda a 60 fps na thread de UI, sem ponte por frame |
| Navegação | React Navigation 7 native stack | Transições nativas, botão voltar do Android, rotas tipadas |
| Mídia | `expo-image-picker`, `expo-media-library`, `expo-sharing` | Seletor e galeria do sistema, sem camada de armazenamento própria |
| Tipografia | Geist + Geist Mono via `expo-font` | Grotesca para display, mono tabular para metadados |
| Ícones | `phosphor-react-native` (light) sobre `react-native-svg` | Traço fino em vez de glifos Material preenchidos |
| Estilo | `StyleSheet` + tokens semânticos em `src/theme` | UI escura de câmera sem kit de componentes: bisel duplo, grão a 3%, entradas escalonadas com cubic-bezier |

## Recursos

| Área | O que faz |
| --- | --- |
| Importar | Seletor do sistema mais quatro silhuetas incluídas, para um clone recém-baixado já servir |
| Camada ao vivo | `GhostOverlay`: arrasto, pinça com ponto focal e rotação com dois dedos como worklets simultâneos |
| Espelho | Inversão horizontal em um toque, animada como virada de carta (`scaleX`) |
| Trava | Desliga todos os gestos da camada e libera a pinça para o zoom da câmera |
| Opacidade | Slider 5%–95% escrevendo direto num shared value do Reanimated |
| Câmera | Foto na resolução máxima, flash off/auto/on, frontal/traseira, grade de terços |
| HDR | Constraint `photoHDR` só quando o aparelho declara suporte |
| Comparar | Slider antes/depois entre a referência e a captura |
| Exportar | Salvar na galeria ou compartilhar pela folha do sistema |
| Alternativa | **Câmera nativa** delega a captura ao app do fabricante quando CameraX/Camera2 falha |

## Arquitetura

```text
App.tsx
└── GestureHandlerRootView
    └── SafeAreaProvider
        └── NavigationContainer (tema escuro)
            └── Native Stack
                ├── ImportScreen          foto da galeria ou silhueta incluída
                ├── CameraScreen          preview ao vivo + camada + controles
                └── CompareScreen         slider antes/depois, salvar, compartilhar

src/
├── assets/samples.ts        registro tipado das poses incluídas (PNG 1080×1350)
├── components/
│   ├── BeforeAfterSlider    clip do Reanimated movido por um pan
│   ├── Bezel                invólucro de bisel duplo
│   ├── CameraControls       obturador, opacidade, flash, espelho, trava, reset
│   ├── GhostOverlay         arrasto + pinça focal + rotação
│   ├── GridOverlay          guias de terços
│   ├── OpacitySlider        slider por responder, escreve um shared value
│   └── TopToolbar           voltar, HDR, grade, câmera nativa
├── hooks/useProCamera.ts    permissões, aparelho + resolução máxima, HDR, captura
├── screens/                 Import, Camera, Compare
├── theme/                   paleta, tokens, tema de navegação
└── types/                   params de navegação, tipos de mídia e câmera
```

### Fluxo de dados

1. `ImportScreen` resolve um `ReferenceImage` (`uri`, `width`, `height`, `source`, `label`).
2. `CameraScreen` entrega ao `GhostOverlay` e mantém a transformação em shared values.
3. `useProCamera` negocia a maior resolução de foto, aplica o constraint de HDR quando houver e captura num arquivo temporário.
4. `CompareScreen` recebe `{ reference, capture }` como params tipados e não os muta.

## Rodando o projeto

### Requisitos

- Node.js 22+ (`.nvmrc` incluído)
- Build de desenvolvimento — **Expo Go não funciona**, VisionCamera é módulo nativo
- Android: JDK 17–21, Android SDK 36, NDK `27.1.12297006`
- iOS: Xcode 16+, CocoaPods e um aparelho físico para testar a câmera

```bash
sdkmanager "platforms;android-36" "build-tools;36.0.0" "ndk;27.1.12297006"
```

### Instalar e rodar

```bash
npm install
npx expo prebuild        # gera android/ e ios/ com as permissões
npm run android          # compila e instala o dev client
npm start                # Metro para o build de desenvolvimento
```

Se você já compilou e só mudou JavaScript, `npm start` com o dev client instalado resolve.

### Scripts

| Comando | Para quê |
| --- | --- |
| `npm start` | Metro para o build de desenvolvimento |
| `npm run android` / `npm run ios` | Compilar e instalar o app nativo |
| `npm run prebuild` | Regerar as pastas nativas a partir do `app.json` |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint flat config |
| `npm run assets` | Regerar ícones, grão e silhuetas (Python 3 + Pillow) |

### APK de release

`npm run prebuild` regera `android/`, e a variante `release` gerada é assinada com a keystore de debug, então instala em qualquer celular. Para reproduzir o artefato de [`releases/`](releases/):

```bash
npx expo prebuild
cd android
JAVA_HOME=/usr/lib/jvm/java-21-openjdk ./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a
```

A saída fica em `android/app/build/outputs/apk/release/app-release.apk`.

## Permissões

| Plataforma | Permissão | Para quê |
| --- | --- | --- |
| Android | `CAMERA` | Preview e captura |
| Android 13+ | `READ_MEDIA_IMAGES` | Escolher referência, salvar captura |
| iOS | `NSCameraUsageDescription` | Preview e captura |
| iOS | `NSPhotoLibraryUsageDescription` | Escolher referência |
| iOS | `NSPhotoLibraryAddUsageDescription` | Salvar captura |

Microfone fica de fora de propósito: o PoseGhost não grava vídeo.

## Notas de implementação

### VisionCamera 5, não 4

Quase todo tutorial ainda mostra a API v4, que não existe mais:

| v4 (docs antigas) | v5 (este repo) |
| --- | --- |
| `useCameraFormat(device, [...])` | `usePhotoOutput({ targetResolution })` + `constraints` |
| `<Camera photoHdr />` | `constraints={[{ photoHDR: true }]}` |
| `camera.takePhoto()` | `photoOutput.capturePhotoToFile(settings, callbacks)` |
| `PhotoFile.path` | `PhotoFile.filePath` — **sem esquema `file://`**, normalizado em `useProCamera` |

Passar um `SharedValue` do Reanimated para `zoom` sem `react-native-vision-camera-worklets` lança `Cannot use Frame Processors`.

### Dois bugs que moldaram os sliders

- **Rotação EXIF.** `capturePhotoToFile` pode devolver um bitmap deitado com `orientation: 'right'`. `useProCamera` troca largura e altura para o quadro ficar em pé e a referência não ganhar faixas pretas.
- **`locationX` no Android.** Durante o arrasto, o Android reporta `locationX` relativo ao filho sob o dedo; ao passar sobre o thumb a opacidade caía para o mínimo e a camada piscava. Agora a posição vem de `pageX` menos a origem da trilha medida com `measureInWindow`.

## Verificação

```bash
npm run typecheck
npm run lint
npx expo-doctor
npx expo export --platform android   # prova que o grafo JS e os assets resolvem
```

Testado num Motorola Edge 60 (Android 16): captura 4096×3072, gestos da camada, importação da galeria, slider de opacidade, salvar e compartilhar, câmera nativa.

## Limitações conhecidas

- **HDR depende do aparelho.** O toggle fica desabilitado quando o dispositivo informa `supportsPhotoHDR === false`; é aplicado por constraint, nunca forçado.
- **Só foto.** Sem vídeo, RAW ou profundidade.
- **iOS está configurado mas não testado** — o código é compartilhado, mas não foi compilado num Mac neste ambiente.
- **O APK é só arm64**, para manter o download leve.

## Contribuindo

Ideias e PRs são bem-vindos. Leia o [CONTRIBUTING.md](./CONTRIBUTING.md) antes de abrir um.

## Licença

MIT © PoseGhost contributors. Ícones e silhuetas são gerados por `scripts/generate-assets.py`, então o repo não carrega material de terceiros.
