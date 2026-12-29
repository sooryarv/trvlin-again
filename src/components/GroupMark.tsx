import { StyleSheet, View } from 'react-native';

import { iconSize, useColors } from '@/theme';
import type { TripGroup } from '@/trips';

export const GROUP_NAMES: Record<TripGroup, string> = {
  now: 'Now',
  upcoming: 'Upcoming',
  possible: 'Possible',
  past: 'Past',
};

/**
 * The small shape for a trip group: a target, a dot, a dashed ring or an X.
 * Each has its own shape, so nobody has to tell them apart by colour.
 */
export function GroupMark({ group }: { group: TripGroup }) {
  const color = useColors().groups[group];

  if (group === 'past') return <Cross size={16} color={color} />;
  return (
    <View
      style={[
        styles.mark,
        { borderColor: color },
        group === 'possible' && styles.dashed,
        group === 'upcoming' && { backgroundColor: color },
      ]}
    >
      {group === 'now' && <View style={[styles.bullseye, { backgroundColor: color }]} />}
    </View>
  );
}

/** An X drawn as two crossed bars. Like every icon, it grows with the reader's text. */
export function Cross({ size, color }: { size: number; color: string }) {
  const bar = {
    top: iconSize(size * 0.4),
    width: iconSize(size),
    height: iconSize(size / 5),
    borderRadius: size,
    backgroundColor: color,
  };
  return (
    <View style={[styles.cross, { width: iconSize(size), height: iconSize(size) }]}>
      <View style={[styles.bar, bar, styles.falling]} />
      <View style={[styles.bar, bar, styles.rising]} />
    </View>
  );
}

const styles = StyleSheet.create({
  mark: {
    flexShrink: 0,
    width: iconSize(16),
    height: iconSize(16),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: iconSize(2),
    borderRadius: 999,
  },
  dashed: { borderStyle: 'dashed' },
  bullseye: { width: iconSize(6), height: iconSize(6), borderRadius: 999 },
  cross: { flexShrink: 0 },
  bar: { position: 'absolute' },
  falling: { transform: [{ rotate: '45deg' }] },
  rising: { transform: [{ rotate: '-45deg' }] },
});
