import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ArrowCounterClockwise, CaretLeft, Check, DownloadSimple, ShareNetwork } from 'phosphor-react-native';
import * as Haptics from 'expo-haptics';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { useCallback, useState } from 'react';
import { Alert, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BeforeAfterSlider } from '@/components/BeforeAfterSlider';
import { Bezel } from '@/components/Bezel';
import { Grain } from '@/components/Grain';
import { IconButton } from '@/components/IconButton';
import { PillButton } from '@/components/PillButton';
import { colors, control, motion, radii, spacing, typography } from '@/theme';
import type { RootStackParamList } from '@/types/navigation';

type CompareScreenProps = NativeStackScreenProps<RootStackParamList, 'Compare'>;

type SaveState = 'idle' | 'saving' | 'saved';

const EASE = Easing.bezier(...motion.curve);

export function CompareScreen({ route, navigation }: CompareScreenProps) {
  const { reference, capture, referenceTransform, referenceMirrored } = route.params;
  const { width, height } = useWindowDimensions();

  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [isSharing, setIsSharing] = useState(false);

  const frameWidth = width - spacing.lg * 2 - 8;
  const aspectRatio = capture.height === 0 ? 0.75 : capture.width / capture.height;
  const frameHeight = Math.min(frameWidth / aspectRatio, height * 0.54);

  const saveToLibrary = useCallback(async () => {
    if (saveState !== 'idle') return;
    setSaveState('saving');

    try {
      const permission = await MediaLibrary.requestPermissionsAsync(true, ['photo']);

      if (!permission.granted) {
        setSaveState('idle');
        Alert.alert(
          'Permission needed',
          'Allow PoseGhost to add photos to your library, then try again.',
        );
        return;
      }

      await MediaLibrary.Asset.create(capture.uri);
      setSaveState('saved');
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (cause) {
      setSaveState('idle');
      Alert.alert(
        'Could not save the photo',
        cause instanceof Error ? cause.message : 'The gallery rejected the file.',
      );
    }
  }, [capture.uri, saveState]);

  const shareCapture = useCallback(async () => {
    if (isSharing) return;
    setIsSharing(true);

    try {
      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert('Sharing unavailable', 'This phone cannot hand files to other apps.');
        return;
      }

      await Sharing.shareAsync(capture.uri, {
        mimeType: 'image/jpeg',
        dialogTitle: 'Share your PoseGhost capture',
      });
    } catch (cause) {
      Alert.alert(
        'Could not share the photo',
        cause instanceof Error ? cause.message : 'The share sheet failed to open.',
      );
    } finally {
      setIsSharing(false);
    }
  }, [capture.uri, isSharing]);

  const saved = saveState === 'saved';

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <Grain />

      <Animated.View entering={FadeIn.duration(500).easing(EASE)} style={styles.header}>
        <IconButton
          Icon={CaretLeft}
          label="Back to the camera"
          onPress={() => navigation.goBack()}
          size={44}
        />
        <View style={styles.headerText}>
          <Text style={styles.title}>Your shot</Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {reference.label}
          </Text>
        </View>
      </Animated.View>

      <View style={styles.stage}>
        <Animated.View
          entering={FadeInDown.duration(motion.entrance).easing(EASE)}
          style={styles.frameWrap}
        >
          <Bezel radius={radii.xl} coreStyle={styles.frameCore}>
            <BeforeAfterSlider
              referenceUri={reference.uri}
              captureUri={capture.uri}
              referenceTransform={referenceTransform}
              referenceMirrored={referenceMirrored}
              width={frameWidth}
              height={frameHeight}
            />
          </Bezel>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(motion.stagger)
            .duration(motion.entrance)
            .easing(EASE)}
          style={styles.metaRow}
        >
          <Text style={styles.meta}>
            {capture.width} × {capture.height}
          </Text>
          <View style={styles.metaDot} />
          <Text style={styles.metaMuted}>Drag to compare</Text>
        </Animated.View>
      </View>

      <Animated.View
        entering={FadeInDown.delay(motion.stagger * 2)
          .duration(motion.entrance)
          .easing(EASE)}
        style={styles.actions}
      >
        <IconButton
          Icon={ArrowCounterClockwise}
          label="Retake the photo"
          onPress={() => navigation.goBack()}
          size={control.toolbarButton + 4}
        />

        <PillButton
          label={saved ? 'Saved to gallery' : 'Save to gallery'}
          Icon={saved ? Check : DownloadSimple}
          onPress={saveToLibrary}
          loading={saveState === 'saving'}
          style={styles.saveButton}
        />

        <IconButton
          Icon={ShareNetwork}
          label="Share the photo"
          onPress={shareCapture}
          disabled={isSharing}
          size={control.toolbarButton + 4}
        />
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  title: {
    ...typography.title,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.mono,
    color: colors.textMuted,
  },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  frameWrap: {
    width: '100%',
  },
  frameCore: {
    backgroundColor: colors.black,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxs,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  meta: {
    ...typography.mono,
    color: colors.textPrimary,
  },
  metaDot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.textMuted,
  },
  metaMuted: {
    ...typography.mono,
    color: colors.textMuted,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingBottom: spacing.md,
  },
  saveButton: {
    flex: 1,
  },
});
