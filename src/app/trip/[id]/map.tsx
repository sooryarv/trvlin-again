import { useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton } from '@/components/BackButton';
import { dayInAddress, daysOf } from '@/components/dayNames';
import type { Day } from '@/components/dayNames';
import { MapNotice } from '@/components/MapNotice';
import { NoTrip } from '@/components/NoTrip';
import { PlanSheet } from '@/components/PlanSheet';
import { useToday } from '@/components/useToday';
import { MapView } from '@/map';
import { useTrips } from '@/storage';
import { MIN_TOUCH, spacing, useColors } from '@/theme';
import { daysBetween, hasLocation, stopsOn } from '@/trips';

/** One day of a trip on a full-screen map, with the whole trip in a list you can pull up. */
export default function TripMapScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const { id, day: asked } = useLocalSearchParams<{ id: string; day?: string }>();
  const { data } = useTrips();
  const [picked, setPicked] = useState<{ day: Day; stopId: string | null } | null>(null);
  /**
   * How much of the map the list covers, and the least it can. The map waits for
   * them, so it opens in the right place.
   */
  const [covered, setCovered] = useState<number | null>(null);
  const [leastCovered, setLeastCovered] = useState(0);
  const settled = useCallback((height: number, smallest: number) => {
    setCovered(height);
    setLeastCovered(smallest);
  }, []);
  const trip = data.trips.find((other) => other.id === id);
  if (!trip) return <NoTrip />;

  const days = daysOf(trip);
  const pinsOn = (day: Day) => stopsOn(data, id, day).filter(hasLocation);
  // Opens on the day it was asked for, then today if the trip is on, then the first day with
  // something to see.
  const todayNumber = trip.startDate ? daysBetween(trip.startDate, today) + 1 : 0;
  const askedDay = days.find((day) => dayInAddress(day) === asked);
  const firstPinned = [todayNumber, ...days].find(
    (day) => days.includes(day) && pinsOn(day).length > 0,
  );
  const day = picked ? picked.day : (askedDay ?? firstPinned ?? null);
  // Not once it's been removed, or moved to a day that isn't on the map.
  const chosenId = stopsOn(data, id, day).find((stop) => stop.id === picked?.stopId)?.id ?? null;

  return (
    <View style={[styles.screen, { backgroundColor: colors.map.land }]}>
      {covered !== null && (
        <MapView
          stops={pinsOn(day)}
          isTrail={day !== null}
          chosenId={chosenId}
          covered={covered}
          leastCovered={leastCovered}
          coveredTop={insets.top + MIN_TOUCH}
          onChoose={(stop) => setPicked({ day, stopId: stop.id })}
          failure={(tryAgain) => <MapNotice onRetry={tryAgain} />}
        />
      )}
      <View style={[styles.back, { top: insets.top + spacing.m, left: insets.left + spacing.m }]}>
        <BackButton to={`/trip/${id}`} label={`Back to ${trip.name}`} />
      </View>
      <PlanSheet
        data={data}
        trip={trip}
        day={day}
        chosenId={chosenId}
        onDay={(next) => setPicked({ day: next, stopId: null })}
        onChoose={(stop) => setPicked({ day: stop.day, stopId: stop.id })}
        onSettle={settled}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, overflow: 'hidden' },
  back: { position: 'absolute' },
});
