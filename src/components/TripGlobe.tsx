import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Globe } from '@/globe';
import type { GlobePin } from '@/globe';
import { MIN_TOUCH, spacing, text, textSize, useColors } from '@/theme';
import { firstPinned } from '@/trips';
import type { groupTrips, TripData, TripGroup } from '@/trips';

import { GROUP_NAMES, GroupMark } from './GroupMark';

type Props = {
  data: TripData;
  groups: ReturnType<typeof groupTrips>;
  onJump: (group: TripGroup) => void;
};

/** Every trip on a globe, and a key that jumps to each group. */
export function TripGlobe({ data, groups, onJump }: Props) {
  const router = useRouter();
  const colors = useColors();

  const pins = groups.flatMap(({ group, trips }) =>
    trips.flatMap(({ id, name }): GlobePin[] => {
      const place = firstPinned(data, id);
      if (!place) return [];
      const { latitude, longitude } = place;
      return [{ id, name, group, latitude, longitude }];
    }),
  );

  return (
    <View style={styles.row}>
      {/* The groups are in order, so the first pin is the current or next trip. */}
      <Globe
        pins={pins}
        restOn={pins[0]?.id ?? null}
        onOpen={(id) => router.push(`/trip/${id}`)}
      />
      {groups.length > 0 && (
        <View style={styles.key}>
          {groups.map(({ group, trips }) => (
            <Pressable
              key={group}
              role="button"
              aria-label={`${GROUP_NAMES[group]}, ${trips.length}`}
              onPress={() => onJump(group)}
              style={({ pressed }) => [styles.entry, pressed && styles.pressed]}
            >
              <GroupMark group={group} />
              <Text style={[text.body, { color: colors.text }]}>{GROUP_NAMES[group]}</Text>
              <Text style={[text.body, { color: colors.secondaryText }]}>{trips.length}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // With large text the key drops below the globe.
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: spacing.m,
    rowGap: spacing.s,
    marginTop: spacing.s,
  },
  key: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: spacing.s,
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: textSize(120),
    // On a wide screen this makes two even columns, instead of three and a leftover.
    maxWidth: textSize(280),
  },
  entry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.s,
    flexGrow: 1,
    flexBasis: textSize(118),
    minHeight: MIN_TOUCH,
  },
  pressed: { opacity: 0.6 },
});
