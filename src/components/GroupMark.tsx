import { StyleSheet, View } from 'react-native';

import { useColors } from '@/theme';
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

/** An X drawn as two crossed bars. */
export function Cross({ size, color }: { size: number; color: string }) {
  const bar = { width: size, height: size / 5, borderRadius: size / 10, backgroundColor: color };
  return (
    <View style={[styles.cross, { width: size, height: size }]}>
      <View style={[styles.bar, bar, { top: size * 0.4 }, styles.falling]} />
      <View style={[styles.bar, bar, { top: size * 0.4 }, styles.rising]} />
    </View>
  );
}

const styles = StyleSheet.create({
  mark: {
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderRadius: 8,
  },
  dashed: { borderStyle: 'dashed' },
  bullseye: { width: 6, height: 6, borderRadius: 3 },
  cross: { flexShrink: 0 },
  bar: { position: 'absolute' },
  falling: { transform: [{ rotate: '45deg' }] },
  rising: { transform: [{ rotate: '-45deg' }] },
});
