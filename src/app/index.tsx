import { Link, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Backup } from '@/components/Backup';
import { Button } from '@/components/Button';
import { count } from '@/components/dateRange';
import { GROUP_NAMES, GroupMark } from '@/components/GroupMark';
import { Screen } from '@/components/Screen';
import type { Scroller } from '@/components/Screen';
import { TripGlobe } from '@/components/TripGlobe';
import { TripPass } from '@/components/TripPass';
import { useReduceMotion } from '@/components/useReduceMotion';
import { useToday } from '@/components/useToday';
import { changeTrips, useTrips } from '@/storage';
import { spacing, text, useColors } from '@/theme';
import { addSampleTrips, groupTrips } from '@/trips';
import type { TripGroup } from '@/trips';

/** Past trips add up, so only the latest few show at first. */
const PAST_SHOWN = 2;

/** The home screen: every trip on one page, grouped by when it is. */
export default function TripsScreen() {
  const router = useRouter();
  const colors = useColors();
  const today = useToday();
  const { data } = useTrips();
  const [showAllPast, setShowAllPast] = useState(false);
  const reduceMotion = useReduceMotion();
  const scroller = useRef<Scroller>(null);
  const page = useRef<ComponentRef<typeof View>>(null);
  const sections = useRef<Partial<Record<TripGroup, ComponentRef<typeof View> | null>>>({});
  const newTrip = () => router.push('/trip/new');
  const groups = groupTrips(data.trips, today);

  function jumpTo(group: TripGroup) {
    // Measured now, because a trip added or deleted since moves everything below it.
    if (!page.current) return;
    sections.current[group]?.measureLayout(page.current, (_x, y) =>
      scroller.current?.scrollTo({ y, animated: !reduceMotion }),
    );
  }

  return (
    <Screen
      hasTrail
      scroller={scroller}
      right={
        groups.length > 0 && (
          <Button label="New trip" bold onPress={newTrip} />
        )
      }
    >
      <View ref={page}>
        <Text role="heading" aria-level={1} style={[text.largeTitle, { color: colors.text }]}>
          Trips
        </Text>

        <TripGlobe data={data} groups={groups} onJump={jumpTo} />

        {groups.length === 0 && (
          <View style={styles.empty}>
            <Text style={[text.body, styles.centered, { color: colors.secondaryText }]}>
              Every expedition starts with a name. The dates can wait.
            </Text>
            <Button label="New trip" kind="filled" onPress={newTrip} />
            <Button
              label="Load sample trips"
              onPress={() => void changeTrips((latest) => addSampleTrips(latest, today))}
            />
          </View>
        )}

        {groups.map(({ group, trips }) => {
          const isLong = group === 'past' && trips.length > PAST_SHOWN;
          const shown = isLong && !showAllPast ? trips.slice(0, PAST_SHOWN) : trips;
          return (
            <View
              key={group}
              ref={(section) => {
                sections.current[group] = section;
              }}
              style={styles.group}
            >
              <View style={styles.heading}>
                <GroupMark group={group} />
                <Text role="heading" aria-level={2} style={[text.title, { color: colors.text }]}>
                  {GROUP_NAMES[group]}
                </Text>
              </View>
              {shown.map((trip) => (
                <Link key={trip.id} href={`/trip/${trip.id}`} asChild>
                  <Pressable style={({ pressed }) => pressed && styles.pressed}>
                    <TripPass
                      trip={trip}
                      today={today}
                      places={data.stops.filter(({ tripId }) => tripId === trip.id).length}
                    />
                  </Pressable>
                </Link>
              ))}
              {isLong && (
                <Button
                  label={showAllPast ? 'Show fewer' : `See all ${count(trips.length, 'past trip')}`}
                  onPress={() => setShowAllPast(!showAllPast)}
                />
              )}
            </View>
          );
        })}

        <Backup today={today} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', gap: spacing.m, paddingVertical: spacing.xl },
  centered: { textAlign: 'center' },
  group: { gap: spacing.m, marginTop: spacing.xl },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pressed: { opacity: 0.6 },
});
