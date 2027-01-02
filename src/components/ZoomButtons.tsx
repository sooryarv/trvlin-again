import { StyleSheet, View } from 'react-native';

import { iconSize, spacing, useColors } from '@/theme';

import { RoundButton } from './RoundButton';

/** How much closer one tap brings you. */
const STEP = 1.8;

/** For everyone who can't pinch, or would rather not. */
export function ZoomButtons({ onZoom }: { onZoom: (by: number) => void }) {
  const { accent: backgroundColor } = useColors();
  const bar = <View style={[styles.bar, { backgroundColor }]} />;

  return (
    <View style={styles.buttons}>
      <RoundButton label="Closer" onPress={() => onZoom(STEP)}>
        <View style={styles.sign}>
          {bar}
          <View style={[styles.bar, styles.upright, { backgroundColor }]} />
        </View>
      </RoundButton>
      <RoundButton label="Further away" onPress={() => onZoom(1 / STEP)}>
        <View style={styles.sign}>{bar}</View>
      </RoundButton>
    </View>
  );
}

const styles = StyleSheet.create({
  buttons: { gap: spacing.s },
  sign: {
    width: iconSize(16),
    height: iconSize(16),
    alignItems: 'center',
    justifyContent: 'center',
  },
  bar: { width: iconSize(16), height: iconSize(2.5), borderRadius: 2 },
  upright: { position: 'absolute', transform: [{ rotate: '90deg' }] },
});
