import { useRouter } from 'expo-router';
import type { ComponentRef, Ref } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Globe } from '@/globe';
import type { GlobePin, RestOn } from '@/globe';
import { Compass, paperMarks } from '@/paper';
import { MIN_TOUCH, spacing, text, textSize, useColors } from '@/theme';
import { firstPinned } from '@/trips';
import type { groupTrips, TripData, TripGroup } from '@/trips';

import { CountryKey } from './CountryKey';
import { globeWords } from './countryWords';
import { GROUP_NAMES, GroupMark } from './GroupMark';
import type { TripSection } from './tripSections';

type Props = {
  data: TripData;
  groups: ReturnType<typeof groupTrips>;
  onJump: (group: TripGroup) => void;
  /** The trip that just ended. Its pin turns into an X when it's stamped. */
  ended?: TripSection;
  /** What to turn to for now, instead of where it usually rests. */
  turnTo?: RestOn | null;
  /** Whether it takes over from the big globe on the front page. */
  goesOn: boolean;
  /** The globe with its compass, for moving them. */
  ref?: Ref<ComponentRef<typeof View>>;
};

/** Your trips, home and countries on a globe, and a key that jumps to each group of trips. */
export function TripGlobe({ data, groups, onJump, ended, turnTo, goesOn, ref }: Props) {
  const router = useRouter();
  const colors = useColors();

  const { countries } = data;
  const { home } = data.profile;
  const endedId = ended?.trips[0].id;
  const trips = groups.flatMap(({ group, trips }) =>
    trips.flatMap(({ id, name }): GlobePin[] => {
      const place = firstPinned(data, id);
      if (!place) return [];
      const { latitude, longitude } = place;
      const mark = id === endedId && ended ? ended.mark : group;
      return [{ id, name, group: mark, latitude, longitude }];
    }),
  );
  const pins: GlobePin[] = home
    ? [...trips, { ...home, id: 'home', name: `Home, ${home.name}`, group: 'home' }]
    : trips;
  // It rests on the trip you're on, then one that just ended, then home. Without a home it's
  // the next trip, which is the first pin because the groups are in order.
  const current = trips.find(({ group }) => group === 'now');
  const endedPin = groups[0]?.group !== 'now' && trips.find(({ id }) => id === endedId);
  const restOn = turnTo || current || endedPin || home || trips[0] || null;

  // In pairs, so large text makes two even rows and never three and a leftover.
  const pairs = [groups.slice(0, 2), groups.slice(2)].filter((pair) => pair.length > 0);

  return (
    <View style={styles.top}>
      <View {...paperMarks.start}>
        <View ref={ref}>
          <Compass />
          <Globe
            pins={pins}
            countries={countries}
            restOn={restOn}
            goesOn={goesOn}
            label={globeWords({ trips: trips.length, home, countries })}
            onOpen={(id) =>
              router.push(id === 'home' ? '/settings/home?from=trips' : `/trip/${id}`)
            }
          />
        </View>
      </View>
      <CountryKey countries={countries} />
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
  pair: { flexDirection: 'row', flexShrink: 1, flexBasis: textSize(150) },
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
