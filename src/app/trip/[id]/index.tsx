import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { ActionSheet } from '@/components/ActionSheet';
import type { Action } from '@/components/ActionSheet';
import { BackLink } from '@/components/BackLink';
import { Button } from '@/components/Button';
import { count, dateRange, weekday } from '@/components/dateRange';
import { DaySection } from '@/components/DaySection';
import { NoTrip } from '@/components/NoTrip';
import { Screen } from '@/components/Screen';
import { changeTrips, useTrips } from '@/storage';
import { text, useColors } from '@/theme';
import {
  addStop,
  dateOfDay,
  dayCount,
  moveStop,
  newId,
  removeStop,
  stopsOn,
  trailKm,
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

  const length = dayCount(trip);
  const days: (number | null)[] = [...Array.from({ length }, (_, index) => index + 1), null];
  const nameOf = (day: number | null) => (day === null ? 'Maybe' : `Day ${day}`);

  function noteFor(day: number | null) {
    if (day === null) return 'Not on a day yet';
    const date = weekday(dateOfDay(trip!, day)!);
    const km = trailKm(stopsOn(data, id, day)).toFixed(1);
    return km === '0.0' ? date : `${date} · ${km} km in a straight line`;
  }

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
          label: `Move to ${nameOf(other)}`,
          onPress: move(other, Infinity, `${name} moved to ${nameOf(other)}`),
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
        <DaySection
          key={day}
          title={nameOf(day)}
          note={noteFor(day)}
          stops={stopsOn(data, id, day)}
          isMaybe={day === null}
          onAdd={(name) => add(name, day)}
          onChoose={setChosen}
        />
      ))}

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
