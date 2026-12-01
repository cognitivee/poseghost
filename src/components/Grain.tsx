import { Image, StyleSheet } from 'react-native';

/**
 * Fixed film grain. Kept at 3% so it adds tooth to the blacks without touching
 * the camera preview or the text contrast.
 */
export function Grain() {
  return (
    <Image
      source={require('../../assets/grain.png')}
      style={styles.grain}
      resizeMode="repeat"
      pointerEvents="none"
      accessible={false}
    />
  );
}

const styles = StyleSheet.create({
  grain: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.035,
  },
});
