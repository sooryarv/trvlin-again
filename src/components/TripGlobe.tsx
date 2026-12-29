import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Globe } from '@/globe';
import type { GlobePin } from '@/globe';
import { Compass, paperMarks } from '@/paper';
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

  // In pairs, so large text makes two even rows and never three and a leftover.
  const pairs = [groups.slice(0, 2), groups.slice(2)].filter((pair) => pair.length > 0);

  return (
    <View style={styles.top}>
      <View {...paperMarks.start}>
        <Compass />
        {/* The groups are in order, so the first pin is the current or next trip. */}
        <Globe
          pins={pins}
          restOn={pins[0]?.id ?? null}
          onOpen={(id) => router.push(`/trip/${id}`)}
        />
      </View>
      {groups.length > 0 && (
        <View style={styles.key}>
          {pairs.map((pair) => (
            <View key={pair[0].group} style={[styles.pair, { flexGrow: pair.length }]}>
              {pair.map(({ group, trips }) => (
                <Pressable
                  key={group}
                  role="button"
                  aria-label={`${GROUP_NAMES[group]}, ${trips.length}`}
                  onPress={() => onJump(group)}
                  style={({ pressed }) => [styles.entry, pressed && styles.pressed]}
                >
                  <View {...paperMarks.words} style={styles.amount}>
                    <GroupMark group={group} />
                    <Text style={[text.headline, { color: colors.text }]}>{trips.length}</Text>
                  </View>
                  <Text style={[text.footnote, { color: colors.secondaryText }]}>
                    {GROUP_NAMES[group]}
                  </Text>
                </Pressable>
              ))}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // The gap leaves room for the compass's lowest point.
  top: { alignItems: 'center', gap: spacing.l, marginTop: spacing.l },
  key: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: spacing.s,
    width: '100%',
    maxWidth: textSize(400),
  },
  pair: { flexDirection: 'row', flexBasis: textSize(150) },
  entry: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    flex: 1,
    minHeight: MIN_TOUCH + spacing.s,
  },
  amount: { flexDirection: 'row', alignItems: 'center', gap: spacing.s },
  pressed: { opacity: 0.6 },
});
