import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as ImagePicker from 'expo-image-picker';
import { ImageSquare } from 'phosphor-react-native';
import { useCallback, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SAMPLE_POSES, type SamplePose } from '@/assets/samples';
import { ActionButton } from '@/components/ActionButton';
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
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.wordmark}>PoseGhost</Text>
        <View style={styles.import}>
          <Text accessibilityRole="header" style={styles.title}>Choose a reference</Text>
          <ActionButton
            label={isPicking ? 'Opening photo library…' : 'Import a photo'}
            Icon={ImageSquare}
            onPress={pickFromLibrary}
            loading={isPicking}
            style={styles.importButton}
          />
        </View>

        <Text accessibilityRole="header" style={styles.section}>Built-in poses</Text>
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
              <View style={styles.mount}>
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
  screen: { flex: 1, backgroundColor: colors.paper },
  content: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  wordmark: {
    ...typography.label,
    color: colors.ink,
    marginTop: spacing.md,
    marginBottom: spacing.lg,
    alignSelf: 'flex-start',
    borderBottomWidth: 2,
    borderBottomColor: colors.paperMark,
    paddingBottom: spacing.xxs,
  },
  import: { gap: spacing.sm },
  title: { ...typography.title, color: colors.ink },
  importButton: { backgroundColor: colors.ink },
  section: {
    ...typography.label,
    color: colors.ink,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.paperRule,
    paddingTop: spacing.sm,
  },
  sheet: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.md },
  sample: { width: '48%' },
  mount: { aspectRatio: 1, backgroundColor: colors.surfaceElevated, padding: spacing.xs },
  photo: { width: '100%', height: '100%' },
  caption: { ...typography.caption, color: colors.ink, marginTop: spacing.xxs },
  pressed: { opacity: 0.65 },
});
