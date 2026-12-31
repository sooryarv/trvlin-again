import { StyleSheet, View } from 'react-native';

import { iconSize as at } from '@/theme';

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

/** A pencil, for something you can change right here. */
export function PenIcon({ color }: Props) {
  return (
    <View style={[styles.icon, styles.pencil]}>
      <View style={[styles.shaft, { borderColor: color }]} />
      <View style={[styles.point, { borderTopColor: color }]} />
    </View>
  );
}

/** Points down, beside a name that opens a menu. */
export function MenuIcon({ color }: Props) {
  return (
    <View style={styles.icon}>
      <View style={[styles.arrow, { borderColor: color }]} />
    </View>
  );
}

/** Three lines, for something you can drag up and down. */
export function HandleIcon({ color }: Props) {
  return (
    <View style={[styles.icon, styles.fixed, styles.lines]}>
      {[0, 1, 2].map((line) => (
        <View key={line} style={[styles.dragLine, { backgroundColor: color }]} />
      ))}
    </View>
  );
}

/** Two corners pulling apart: opens something to its full size. */
export function OpenIcon({ color }: Props) {
  return (
    <View style={[styles.icon, styles.fixed]}>
      <View style={[styles.corner, styles.topCorner, { borderColor: color }]} />
      <View style={[styles.corner, styles.bottomCorner, { borderColor: color }]} />
      <View style={[styles.pull, { backgroundColor: color }]} />
    </View>
  );
}

/** A cog wheel: eight teeth around a ring, and a smaller ring inside. */
export function GearIcon({ color }: Props) {
  return (
    <View style={styles.gear}>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((turn) => (
        <View key={turn} style={[styles.spoke, { transform: [{ rotate: `${turn}deg` }] }]}>
          <View style={[styles.tooth, { backgroundColor: color }]} />
        </View>
      ))}
      <View style={[styles.rim, { borderColor: color }]} />
      <View style={[styles.hub, { borderColor: color }]} />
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
  icon: { width: at(22), height: at(22), alignItems: 'center', justifyContent: 'center' },
  // These two keep their size: one sits on the small map, the other must leave room for names.
  fixed: { width: 22, height: 22 },
  handle: {
    width: at(8),
    height: at(3),
    borderWidth: at(1.5),
    borderBottomWidth: 0,
    borderTopLeftRadius: at(2),
    borderTopRightRadius: at(2),
  },
  lid: { width: at(18), height: at(2), borderRadius: at(1) },
  can: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'center',
    width: at(14),
    height: at(14),
    marginTop: at(1),
    borderWidth: at(1.5),
    borderTopWidth: 0,
    borderBottomLeftRadius: at(3),
    borderBottomRightRadius: at(3),
  },
  rib: { width: at(1.5), height: at(7), borderRadius: at(1) },
  page: {
    width: at(18),
    height: at(18),
    borderWidth: at(1.5),
    borderRadius: at(4),
    overflow: 'hidden',
  },
  header: { height: at(4) },
  // Two sides of a small square, turned.
  arrow: {
    width: at(10),
    height: at(10),
    marginBottom: at(5),
    borderRightWidth: at(2.5),
    borderBottomWidth: at(2.5),
    transform: [{ rotate: '45deg' }],
  },
  pencil: { width: at(16), height: at(16), transform: [{ rotate: '45deg' }] },
  shaft: {
    width: at(6),
    height: at(11),
    borderWidth: at(1.5),
    borderTopLeftRadius: at(1.5),
    borderTopRightRadius: at(1.5),
  },
  // A triangle: the top side of a box that has no size of its own.
  point: {
    width: 0,
    height: 0,
    borderLeftWidth: at(3),
    borderRightWidth: at(3),
    borderTopWidth: at(4),
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  lens: {
    position: 'absolute',
    top: at(3),
    left: at(3),
    width: at(13),
    height: at(13),
    borderWidth: at(2),
    borderRadius: at(7),
  },
  grip: {
    position: 'absolute',
    top: at(16),
    left: at(13),
    width: at(7),
    height: at(2),
    borderRadius: at(1),
    transform: [{ rotate: '45deg' }],
  },
  gear: { width: at(26), height: at(26), alignItems: 'center', justifyContent: 'center' },
  // As tall as the wheel, so turning it carries the tooth at its top around the middle.
  spoke: { position: 'absolute', width: at(5), height: at(26), alignItems: 'center' },
  tooth: { width: at(5), height: at(5), borderRadius: at(1.5) },
  rim: {
    position: 'absolute',
    width: at(19),
    height: at(19),
    borderWidth: at(2.5),
    borderRadius: at(10),
  },
  hub: { width: at(8), height: at(8), borderWidth: at(2), borderRadius: at(4) },
  lines: { gap: 4 },
  dragLine: { width: 18, height: 2, borderRadius: 1 },
  corner: { position: 'absolute', width: 8, height: 8, borderWidth: 0 },
  topCorner: { top: 4, right: 4, borderTopWidth: 2, borderRightWidth: 2 },
  bottomCorner: { bottom: 4, left: 4, borderBottomWidth: 2, borderLeftWidth: 2 },
  pull: { width: 17, height: 2, transform: [{ rotate: '-45deg' }] },
  date: { width: at(5), height: at(5), borderRadius: at(1), marginTop: at(2), marginLeft: at(7) },
});
