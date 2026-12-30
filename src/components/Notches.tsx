import { StyleSheet, View } from 'react-native';

import { useColors } from '@/theme';

type Side = 'left' | 'right' | 'top' | 'bottom';

/** Bites out of the two corners where the parts meet. `over` is the width of the line they cover. */
export function Notches({ side, line, over = 1 }: { side: Side; line: string; over?: number }) {
  const { background } = useColors();
  const isRow = side === 'left' || side === 'right';
  const ends: Side[] = isRow ? ['top', 'bottom'] : ['left', 'right'];

  return ends.map((end) => (
    <View key={end} style={[styles.notchArea, { [side]: -over, [end]: -1 }]}>
      <View
        style={[
          styles.notch,
          { [side]: -NOTCH, [end]: -NOTCH, backgroundColor: background, borderColor: line },
        ]}
      />
    </View>
  ));
}

const NOTCH = 8;

const styles = StyleSheet.create({
  notchArea: { position: 'absolute', width: NOTCH + 2, height: NOTCH + 1, overflow: 'hidden' },
  notch: {
    position: 'absolute',
    width: NOTCH * 2,
    height: NOTCH * 2,
    borderWidth: 1,
    borderRadius: NOTCH,
  },
});
