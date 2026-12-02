import { StyleSheet, View } from 'react-native';

import { colors } from '@/theme';

/** Rule-of-thirds guides, drawn 1px wide so they never fight the preview. */
export function GridOverlay() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={[styles.line, styles.vertical, { left: '33.333%' }]} />
      <View style={[styles.line, styles.vertical, { left: '66.666%' }]} />
      <View style={[styles.line, styles.horizontal, { top: '33.333%' }]} />
      <View style={[styles.line, styles.horizontal, { top: '66.666%' }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  line: {
    position: 'absolute',
    backgroundColor: colors.ruleOfThirds,
    borderColor: colors.gridOutline,
  },
  vertical: {
    top: 0,
    bottom: 0,
    width: 2 * StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
  },
  horizontal: {
    left: 0,
    right: 0,
    height: 2 * StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
