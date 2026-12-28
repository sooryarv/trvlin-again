import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton } from '@/components/BackButton';
import { dayName, dayNote, daysOf } from '@/components/dayNames';
import type { Day } from '@/components/dayNames';
import { NoTrip } from '@/components/NoTrip';
import { useToday } from '@/components/useToday';
import { MapView } from '@/map';
import { useTrips } from '@/storage';
import { MIN_TOUCH, spacing, text, useColors } from '@/theme';
import { daysBetween, hasLocation, stopsOn } from '@/trips';

/** One day of a trip on a full-screen map, with a way to switch days. */
export default function TripMapScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data } = useTrips();
  const [picked, setPicked] = useState<{ day: Day } | null>(null);
  const [chosenId, setChosenId] = useState<string | null>(null);
  const trip = data.trips.find((other) => other.id === id);

  const days = trip ? daysOf(trip) : [];
  const pinsOn = (day: Day) => stopsOn(data, id, day).filter(hasLocation);
  // Opens on today if the trip is on, or else on the first day with something to see.
  const todayNumber = trip?.startDate ? daysBetween(trip.startDate, today) + 1 : 0;
  const firstDay =
    [todayNumber, ...days].find((day) => days.includes(day) && pinsOn(day).length > 0) ?? null;
  const day = picked ? picked.day : firstDay;

  if (!trip) return <NoTrip />;

  const stops = pinsOn(day);
  const chosen = stops.find((stop) => stop.id === chosenId);
  const caption =
    chosen?.name ??
    (stops.length ? dayNote(trip, day, stops) : `${dayName(day)} has no places with a pin yet`);

  return (
    <View style={[styles.screen, { backgroundColor: colors.card }]}>
      <MapView stops={stops} isTrail={day !== null} onChoose={(stop) => setChosenId(stop.id)} />
      <View style={[styles.back, { top: insets.top + spacing.m, left: insets.left + spacing.m }]}>
        <BackButton to={`/trip/${id}`} label={`Back to ${trip.name}`} />
      </View>

      <View style={{ paddingBottom: insets.bottom + spacing.s }}>
        <Text role="status" style={[text.body, styles.caption, { color: colors.text }]}>
          {caption}
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          role="tablist"
          contentContainerStyle={styles.tabs}
        >
          {days.map((other) => {
            const isShown = other === day;
            return (
              <Pressable
                key={other}
                role="tab"
                aria-selected={isShown}
                onPress={() => {
                  setPicked({ day: other });
                  setChosenId(null);
                }}
                style={[styles.tab, isShown && { backgroundColor: colors.text }]}
              >
                <Text
                  style={[
                    isShown ? text.headline : text.body,
                    { color: isShown ? colors.background : colors.text },
                  ]}
                >
                  {dayName(other)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  back: { position: 'absolute' },
  caption: { paddingTop: spacing.m, paddingHorizontal: spacing.m },
  tabs: { gap: spacing.xs, padding: spacing.s },
  tab: {
    justifyContent: 'center',
    minHeight: MIN_TOUCH,
    paddingHorizontal: spacing.m,
    borderRadius: 14,
  },
});
