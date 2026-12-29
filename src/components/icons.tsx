import { StyleSheet, View } from 'react-native';

type Props = { color: string };

/** A trash can, drawn from plain shapes so there are no icon files to download. */
export function TrashIcon({ color }: Props) {
  return (
    <View style={styles.icon}>
      <View style={[styles.handle, { borderColor: color }]} />
      <View style={[styles.lid, { backgroundColor: color }]} />
      <View style={[styles.can, { borderColor: color }]}>
        <View style={[styles.rib, { backgroundColor: color }]} />
        <View style={[styles.rib, { backgroundColor: color }]} />
      </View>
    </View>
  );
}

/** A page from a calendar. */
export function DayIcon({ color }: Props) {
  return (
    <View style={styles.icon}>
      <View style={[styles.page, { borderColor: color }]}>
        <View style={[styles.header, { backgroundColor: color }]} />
        <View style={[styles.date, { backgroundColor: color }]} />
      </View>
    </View>
  );
}

/** Three lines, for something you can drag up and down. */
export function HandleIcon({ color }: Props) {
  return (
    <View style={[styles.icon, styles.lines]}>
      {[0, 1, 2].map((line) => (
        <View key={line} style={[styles.dragLine, { backgroundColor: color }]} />
      ))}
    </View>
  );
}

/** Two corners pulling apart: opens something to its full size. */
export function OpenIcon({ color }: Props) {
  return (
    <View style={styles.icon}>
      <View style={[styles.corner, styles.topCorner, { borderColor: color }]} />
      <View style={[styles.corner, styles.bottomCorner, { borderColor: color }]} />
      <View style={[styles.pull, { backgroundColor: color }]} />
    </View>
  );
}

/** A magnifying glass. */
export function SearchIcon({ color }: Props) {
  return (
    <View style={styles.icon}>
      <View style={[styles.lens, { borderColor: color }]} />
      <View style={[styles.grip, { backgroundColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  icon: { width: 22, height: 22, alignItems: 'center', justifyContent: 'center' },
  handle: {
    width: 8,
    height: 3,
    borderWidth: 1.5,
    borderBottomWidth: 0,
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
  },
  lid: { width: 18, height: 2, borderRadius: 1 },
  can: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'center',
    width: 14,
    height: 14,
    marginTop: 1,
    borderWidth: 1.5,
    borderTopWidth: 0,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
  },
  rib: { width: 1.5, height: 7, borderRadius: 1 },
  page: { width: 18, height: 18, borderWidth: 1.5, borderRadius: 4, overflow: 'hidden' },
  header: { height: 4 },
  lens: {
    position: 'absolute',
    top: 3,
    left: 3,
    width: 13,
    height: 13,
    borderWidth: 2,
    borderRadius: 7,
  },
  grip: {
    position: 'absolute',
    top: 16,
    left: 13,
    width: 7,
    height: 2,
    borderRadius: 1,
    transform: [{ rotate: '45deg' }],
  },
  lines: { gap: 4 },
  dragLine: { width: 18, height: 2, borderRadius: 1 },
  corner: { position: 'absolute', width: 8, height: 8, borderWidth: 0 },
  topCorner: { top: 4, right: 4, borderTopWidth: 2, borderRightWidth: 2 },
  bottomCorner: { bottom: 4, left: 4, borderBottomWidth: 2, borderLeftWidth: 2 },
  pull: { width: 17, height: 2, transform: [{ rotate: '-45deg' }] },
  date: { width: 5, height: 5, borderRadius: 1, marginTop: 2, marginLeft: 7 },
});
