import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as ImagePicker from 'expo-image-picker';
import { CaretRight, ImageSquare } from 'phosphor-react-native';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SAMPLE_POSES, type SamplePose } from '@/assets/samples';
import { colors, spacing, typography } from '@/theme';
import type { ReferenceImage } from '@/types/media';
import type { RootStackParamList } from '@/types/navigation';

type ImportScreenProps = NativeStackScreenProps<RootStackParamList, 'Import'>;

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
    <SafeAreaView style={styles.screen}>
      <StatusBar style="light" hidden={false} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={styles.wordmark}>PoseGhost</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ busy: isPicking, disabled: isPicking }}
          accessibilityLabel="Import a photo"
          onPress={pickFromLibrary}
          disabled={isPicking}
          style={({ pressed }) => [styles.import, pressed && styles.pressed]}
        >
          {isPicking
            ? <ActivityIndicator size="small" color={colors.ink} />
            : <ImageSquare size={22} color={colors.ink} />}
          <Text style={styles.importLabel}>{isPicking ? 'Opening library…' : 'Import a photo'}</Text>
          <CaretRight size={16} color={colors.ink} />
        </Pressable>

        <Text accessibilityRole="header" style={styles.section}>Pose studies</Text>
        <View style={styles.sheet}>
          {SAMPLE_POSES.map((sample) => (
            <Pressable
              key={sample.id}
              accessibilityRole="button"
              accessibilityLabel={`Use ${sample.label}`}
              onPress={() => openSample(sample)}
              disabled={isPicking}
              style={({ pressed }) => [styles.sample, pressed && styles.pressed]}
            >
              <View style={[styles.mount, { aspectRatio: sample.aspectRatio }]}>
                <Image source={sample.source} style={styles.photo} resizeMode="contain" accessible={false} />
              </View>
              <Text style={styles.caption}>{sample.label}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
  },
  wordmark: { ...typography.title, color: colors.textPrimary, marginBottom: spacing.md },
  import: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    backgroundColor: colors.textPrimary,
    borderRadius: 3,
  },
  importLabel: { ...typography.label, flex: 1, color: colors.ink },
  section: {
    ...typography.label,
    color: colors.textSecondary,
    marginTop: spacing.lg,
    marginBottom: spacing.xs,
  },
  sheet: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.sm },
  sample: { width: '49%' },
  mount: { backgroundColor: colors.surfaceElevated, overflow: 'hidden' },
  photo: { width: '100%', height: '100%' },
  caption: {
    ...typography.caption,
    color: colors.textSecondary,
    paddingHorizontal: spacing.xxs,
    marginTop: spacing.xxs,
  },
  pressed: { opacity: 0.68 },
});
