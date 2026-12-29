import { Link, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Backup } from '@/components/Backup';
import { Button } from '@/components/Button';
import { count } from '@/components/dateRange';
import { GroupMark } from '@/components/GroupMark';
import { Screen } from '@/components/Screen';
import type { Scroller } from '@/components/Screen';
import { TripGlobe } from '@/components/TripGlobe';
import { TripPass } from '@/components/TripPass';
import { tripSections } from '@/components/tripSections';
import type { TripSection } from '@/components/tripSections';
import { useReduceMotion } from '@/components/useReduceMotion';
import { useSeen } from '@/components/useSeen';
import { useTicketMoment } from '@/components/useTicketMoment';
import { useToday } from '@/components/useToday';
import { changeTrips, useTrips } from '@/storage';
import { spacing, text, useColors } from '@/theme';
import { addSampleTrips, groupTrips } from '@/trips';
import type { TripGroup } from '@/trips';

/** Past trips add up, so only the latest few show at first. */
const PAST_SHOWN = 2;
/** How long the pass that's about to be torn is on the screen first, in milliseconds. */
const LOOK = 500;
/** When the app opens, the globe gets to finish most of its spin before that. */
const SPIN = 2300;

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
  const places = useRef<Partial<Record<TripSection['key'], ComponentRef<typeof View> | null>>>({});
  const endedPass = useRef<ComponentRef<typeof View>>(null);
  const [hasOpened, setHasOpened] = useState(false);
  const newTrip = () => router.push('/trip/new');
  const groups = groupTrips(data.trips, today);
  const ended = useTicketMoment(data.trips, today);
  const isWhole = ended?.stage === 'whole';
  useSeen(endedPass, isWhole && (hasOpened || reduceMotion), LOOK, () => ended?.tear());

  useEffect(() => {
    const timer = setTimeout(() => setHasOpened(true), SPIN);
    return () => clearTimeout(timer);
  }, []);

  const sections = tripSections(groups, ended);
  const back = sections.find(({ key }) => key === 'back');

  function jumpTo(group: TripGroup) {
    // Measured now, because a trip added or deleted since moves everything below it.
    if (!page.current) return;
    const place = places.current[group] ?? places.current.back;
    place?.measureLayout(page.current, (_x, y) =>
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

        <TripGlobe data={data} groups={groups} ended={back} onJump={jumpTo} />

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

        {sections.map(({ key, title, mark, trips }) => {
          const isLong = key === 'past' && trips.length > PAST_SHOWN;
          const shown = isLong && !showAllPast ? trips.slice(0, PAST_SHOWN) : trips;
          return (
            <View
              key={key}
              ref={(section) => {
                places.current[key] = section;
              }}
              // The stub falls over whatever comes next.
              style={[styles.group, key === 'back' && styles.above]}
            >
              <View style={styles.heading}>
                <GroupMark group={mark} />
                <Text role="heading" aria-level={2} style={[text.title, { color: colors.text }]}>
                  {title}
                </Text>
              </View>
              {shown.map((trip) => (
                <Link key={trip.id} href={`/trip/${trip.id}`} asChild>
                  <Pressable
                    ref={key === 'back' ? endedPass : undefined}
                    style={({ pressed }) => pressed && styles.pressed}
                  >
                    <TripPass
                      trip={trip}
                      today={today}
                      ticket={key === 'back' ? (isWhole ? 'whole' : 'torn') : undefined}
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
  above: { zIndex: 1 },
  pressed: { opacity: 0.6 },
});
