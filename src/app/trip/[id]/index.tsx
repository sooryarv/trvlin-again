import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ActionSheet } from '@/components/ActionSheet';
import type { Action } from '@/components/ActionSheet';
import { BackLink } from '@/components/BackLink';
import { Button } from '@/components/Button';
import { count, dateRange } from '@/components/dateRange';
import { dayName, dayNote, daysOf } from '@/components/dayNames';
import { DaySection } from '@/components/DaySection';
import { NoTrip } from '@/components/NoTrip';
import { Screen } from '@/components/Screen';
import { changeTrips, useTrips } from '@/storage';
import { spacing, text, useColors } from '@/theme';
import {
  addStop,
  dayCount,
  hasLocation,
  moveStop,
  newId,
  removeStop,
  stopsOn,
} from '@/trips';
import type { Stop } from '@/trips';

/** A trip as one list: each day in order, then Maybe. */
export default function TripScreen() {
  const router = useRouter();
  const colors = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data } = useTrips();
  const [chosen, setChosen] = useState<Stop | null>(null);
  const trip = data.trips.find((other) => other.id === id);
  if (!trip) return <NoTrip />;

  const days = daysOf(trip);
  const hasPins = data.stops.some((stop) => stop.tripId === id && hasLocation(stop));

  function add(name: string, day: number | null) {
    const stop = { id: newId(), tripId: id, name, latitude: null, longitude: null, day };
    void changeTrips((latest) => addStop(latest, stop));
  }

  /** Everything you can do with a place. Dragging will be a second way, not the only one. */
  function actionsFor({ id: stopId, name, day, position }: Stop): Action[] {
    const move = (toDay: number | null, to: number, message: string) => () =>
      void changeTrips((latest) => moveStop(latest, stopId, toDay, to), message);
    const last = stopsOn(data, id, day).length - 1;

    return [
      ...(position > 0
        ? [{ label: 'Move up', onPress: move(day, position - 1, `${name} moved up`) }]
        : []),
      ...(position < last
        ? [{ label: 'Move down', onPress: move(day, position + 1, `${name} moved down`) }]
        : []),
      ...days
        .filter((other) => other !== day)
        .map((other) => ({
          label: `Move to ${dayName(other)}`,
          onPress: move(other, Infinity, `${name} moved to ${dayName(other)}`),
        })),
      {
        label: 'Remove',
        isDestructive: true,
        onPress: () =>
          void changeTrips((latest) => removeStop(latest, stopId), `${name} removed`),
      },
    ];
  }

  return (
    <Screen
      left={<BackLink to="/" label="Trips" />}
      right={
        <>
          {hasPins && <Button label="Map" onPress={() => router.push(`/trip/${id}/map`)} />}
          <Button label="Edit" onPress={() => router.push(`/trip/${id}/edit`)} />
        </>
      }
    >
      <Text role="heading" aria-level={1} style={[text.largeTitle, { color: colors.text }]}>
        {trip.name}
      </Text>
      <Text style={[text.body, { color: colors.secondaryText }]}>
        {trip.startDate && trip.endDate
          ? `${dateRange(trip.startDate, trip.endDate)}, ${count(dayCount(trip), 'day')}`
          : 'No dates yet'}
      </Text>

      <View style={styles.days}>
        {days.map((day) => (
          <DaySection
            key={day}
            title={dayName(day)}
            note={dayNote(trip, day, stopsOn(data, id, day))}
            stops={stopsOn(data, id, day)}
            isMaybe={day === null}
            onAdd={(name) => add(name, day)}
            onChoose={setChosen}
          />
        ))}
      </View>

      {chosen && (
        <ActionSheet
          title={chosen.name}
          actions={actionsFor(chosen)}
          onClose={() => setChosen(null)}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  days: { gap: spacing.m, marginTop: spacing.l },
});
