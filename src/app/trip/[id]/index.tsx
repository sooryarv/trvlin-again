import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { BackLink } from '@/components/BackLink';
import { Button } from '@/components/Button';
import { count, dateRange, weekday } from '@/components/dateRange';
import { NoTrip } from '@/components/NoTrip';
import { Screen } from '@/components/Screen';
import { StopBadge } from '@/components/StopBadge';
import { useTrips } from '@/storage';
import { spacing, text, useColors } from '@/theme';
import { dateOfDay, dayCount, hasLocation, stopsOn } from '@/trips';
import type { Stop } from '@/trips';

/** A trip as one list: each day in order, then Maybe. */
export default function TripScreen() {
  const router = useRouter();
  const colors = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data } = useTrips();
  const trip = data.trips.find((other) => other.id === id);
  if (!trip) return <NoTrip />;

  const length = dayCount(trip);
  const days = Array.from({ length }, (_, index) => index + 1);

  return (
    <Screen
      left={<BackLink to="/" label="Trips" />}
      right={<Button label="Edit" onPress={() => router.push(`/trip/${id}/edit`)} />}
    >
      <Text role="heading" aria-level={1} style={[text.largeTitle, { color: colors.text }]}>
        {trip.name}
      </Text>
      <Text style={[text.body, { color: colors.secondaryText }]}>
        {trip.startDate && trip.endDate
          ? `${dateRange(trip.startDate, trip.endDate)}, ${count(length, 'day')}`
          : 'No dates yet'}
      </Text>

      {days.map((day) => (
        <Section
          key={day}
          title={`Day ${day}`}
          note={weekday(dateOfDay(trip, day)!)}
          stops={stopsOn(data, id, day)}
          empty="Nothing planned yet"
        />
      ))}
      <Section
        title="Maybe"
        note="Not on a day yet"
        stops={stopsOn(data, id, null)}
        empty="Ideas without a day go here"
      />
    </Screen>
  );
}

type SectionProps = { title: string; note: string; stops: Stop[]; empty: string };

function Section({ title, note, stops, empty }: SectionProps) {
  const colors = useColors();
  const isMaybe = title === 'Maybe';
  // Only places with a pin count, so the numbers match the map.
  const pinned = stops.filter(hasLocation).map(({ id }) => id);

  return (
    <View style={styles.section}>
      <View style={[styles.heading, { borderColor: colors.line }]}>
        <Text role="heading" aria-level={2} style={[text.title, { color: colors.text }]}>
          {title}
        </Text>
        <Text style={[text.footnote, { color: colors.secondaryText }]}>{note}</Text>
      </View>
      {stops.length === 0 && (
        <Text style={[text.body, styles.empty, { color: colors.secondaryText }]}>{empty}</Text>
      )}
      {stops.map((stop) => (
        <View key={stop.id} style={[styles.stop, { borderColor: colors.line }]}>
          <StopBadge number={pinned.indexOf(stop.id) + 1} isMaybe={isMaybe} />
          <View style={styles.words}>
            <Text style={[text.body, { color: colors.text }]}>{stop.name}</Text>
            {!hasLocation(stop) && (
              <Text style={[text.footnote, { color: colors.secondaryText }]}>No pin</Text>
            )}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: spacing.l },
  heading: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: spacing.m,
    paddingBottom: spacing.s,
    borderBottomWidth: 2,
    borderStyle: 'dashed',
  },
  empty: { paddingVertical: 14 },
  stop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.m,
    minHeight: 60,
    paddingVertical: spacing.s,
    borderBottomWidth: 1,
  },
  words: { flex: 1 },
});
