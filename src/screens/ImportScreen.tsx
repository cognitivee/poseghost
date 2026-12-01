import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as ImagePicker from 'expo-image-picker';
import { ArrowUpRight } from 'phosphor-react-native';
import { useCallback, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SAMPLE_POSES, type SamplePose } from '@/assets/samples';
import { Bezel } from '@/components/Bezel';
import { Grain } from '@/components/Grain';
import { PillButton } from '@/components/PillButton';
import { colors, fonts, motion, radii, spacing, typography } from '@/theme';
import type { ReferenceImage } from '@/types/media';
import type { RootStackParamList } from '@/types/navigation';

type ImportScreenProps = NativeStackScreenProps<RootStackParamList, 'Import'>;

const EASE = Easing.bezier(...motion.curve);
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface SampleCardProps {
  sample: SamplePose;
  index: number;
  wide: boolean;
  onPress: (sample: SamplePose) => void;
}

function SampleCard({ sample, index, wide, onPress }: SampleCardProps) {
  const pressed = useSharedValue(0);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: withSpring(1 - pressed.value * 0.03, { damping: 18, stiffness: 240 }) }],
  }));

  return (
    <AnimatedPressable
      onPress={() => onPress(sample)}
      onPressIn={() => {
        pressed.value = 1;
      }}
      onPressOut={() => {
        pressed.value = 0;
      }}
      accessibilityRole="button"
      accessibilityLabel={`Use the ${sample.label} sample pose`}
      style={[{ width: wide ? 214 : 180 }, animatedStyle]}
    >
      <Bezel radius={radii.lg} coreStyle={styles.cardCore}>
        <View style={[styles.cardImageWrap, wide && styles.cardImageWrapWide]}>
          <Image source={sample.source} style={styles.cardImage} resizeMode="contain" />
          <Text style={styles.cardIndex}>{String(index + 1).padStart(2, '0')}</Text>
        </View>
        <View style={styles.cardFooter}>
          <Text style={styles.cardLabel}>{sample.label}</Text>
          <ArrowUpRight size={14} weight="light" color={colors.textMuted} />
        </View>
      </Bezel>
    </AnimatedPressable>
  );
}

export function ImportScreen({ navigation }: ImportScreenProps) {
  const [isPicking, setIsPicking] = useState(false);

  const goToCamera = useCallback(
    (reference: ReferenceImage) => {
      navigation.navigate('Camera', { reference });
    },
    [navigation],
  );

  const pickFromLibrary = useCallback(async () => {
    setIsPicking(true);

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 1,
        exif: false,
        allowsMultipleSelection: false,
      });

      if (result.canceled) return;

      const asset = result.assets[0];
      if (!asset) {
        throw new Error('The picker returned no image.');
      }

      goToCamera({
        uri: asset.uri,
        width: asset.width,
        height: asset.height,
        source: 'library',
        label: asset.fileName ?? 'Library reference',
      });
    } catch (cause) {
      Alert.alert(
        'Could not open that photo',
        cause instanceof Error ? cause.message : 'Try picking a different image.',
      );
    } finally {
      setIsPicking(false);
    }
  }, [goToCamera]);

  const openSample = useCallback(
    (sample: SamplePose) => {
      const resolved = Image.resolveAssetSource(sample.source);

      if (!resolved) {
        throw new Error(`The ${sample.label} sample asset could not be resolved.`);
      }

      goToCamera({
        uri: resolved.uri,
        width: resolved.width ?? 1080,
        height: resolved.height ?? 1350,
        source: 'sample',
        label: sample.label,
      });
    },
    [goToCamera],
  );

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <Grain />
      <ScrollView
        contentContainerStyle={[styles.content, styles.contentGrow]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeIn.duration(620).easing(EASE)} style={styles.topRow}>
          <Bezel radius={16} coreStyle={styles.markCore}>
            <Image source={require('../../assets/icon.png')} style={styles.mark} accessible={false} />
          </Bezel>
          <Text style={styles.wordmark}>PoseGhost</Text>
          <Text style={styles.version}>0.1</Text>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(motion.stagger).duration(motion.entrance).easing(EASE)}
          style={styles.hero}
        >
          <View style={styles.eyebrow}>
            <View style={styles.eyebrowDot} />
            <Text style={styles.eyebrowLabel}>Reference camera</Text>
          </View>
          <Text style={styles.title}>Match the pose,{'\n'}not the guess.</Text>
          <Text style={styles.subtitle}>
            Lay a shot you love over the live camera, frame yourself against it, and keep the
            photo.
          </Text>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(motion.stagger * 2)
            .duration(motion.entrance)
            .easing(EASE)}
        >
          <PillButton
            label="Choose from gallery"
            Icon={ArrowUpRight}
            onPress={pickFromLibrary}
            loading={isPicking}
          />
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(motion.stagger * 3)
            .duration(motion.entrance)
            .easing(EASE)}
          style={styles.sectionHead}
        >
          <Text style={styles.sectionLabel}>Samples</Text>
          <Text style={styles.sectionCount}>{String(SAMPLE_POSES.length).padStart(2, '0')}</Text>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(motion.stagger * 4)
            .duration(motion.entrance)
            .easing(EASE)}
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.strip}
            decelerationRate="fast"
          >
            {SAMPLE_POSES.map((sample, index) => (
              <SampleCard
                key={sample.id}
                sample={sample}
                index={index}
                wide={index % 2 === 0}
                onPress={openSample}
              />
            ))}
          </ScrollView>
        </Animated.View>

        <Animated.Text
          entering={FadeIn.delay(motion.stagger * 5).duration(motion.entrance).easing(EASE)}
          style={styles.footer}
        >
          No account · no upload · MIT licensed
        </Animated.Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  contentGrow: {
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: spacing.sm,
  },
  markCore: {
    backgroundColor: colors.surfaceElevated,
  },
  mark: {
    width: 34,
    height: 34,
    borderRadius: 12,
  },
  wordmark: {
    flex: 1,
    fontFamily: fonts.monoMedium,
    fontSize: 12,
    letterSpacing: 3,
    color: colors.textPrimary,
    textTransform: 'uppercase',
  },
  version: {
    ...typography.mono,
    color: colors.textMuted,
  },
  hero: {
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  eyebrow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
    backgroundColor: colors.glassHighlight,
  },
  eyebrowDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.accent,
  },
  eyebrowLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  title: {
    ...typography.display,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    maxWidth: 300,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
  },
  sectionLabel: {
    ...typography.caption,
    color: colors.textMuted,
  },
  sectionCount: {
    ...typography.mono,
    color: colors.textMuted,
  },
  strip: {
    gap: spacing.sm,
    paddingRight: spacing.lg,
    alignItems: 'flex-end',
  },
  cardCore: {
    backgroundColor: colors.surfaceElevated,
  },
  cardImageWrap: {
    height: 208,
    margin: spacing.xs,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardImageWrapWide: {
    height: 246,
  },
  cardImage: {
    width: '82%',
    height: '86%',
  },
  cardIndex: {
    position: 'absolute',
    top: spacing.xs,
    left: spacing.sm,
    ...typography.mono,
    color: colors.textMuted,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
    paddingBottom: spacing.sm,
    paddingTop: 2,
  },
  cardLabel: {
    ...typography.label,
    color: colors.textPrimary,
  },
  footer: {
    ...typography.caption,
    color: colors.textMuted,
    textAlign: 'center',
    paddingTop: spacing.section,
  },
});
