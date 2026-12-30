import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ActionSheet } from '@/components/ActionSheet';
import type { Action } from '@/components/ActionSheet';
import { BackLink } from '@/components/BackLink';
import { Button } from '@/components/Button';
import { CornerMap } from '@/components/CornerMap';
import { count, dateRange } from '@/components/dateRange';
import { dayFacts, dayInAddress, dayName, dayOnMap, daysOf } from '@/components/dayNames';
import type { Day } from '@/components/dayNames';
import { DaySection } from '@/components/DaySection';
import { useDistances } from '@/components/distances';
import { DragList } from '@/components/DragList';
import { useLastDayOnMap } from '@/components/lastDayOnMap';
import { NoTrip } from '@/components/NoTrip';
import { PageTitle } from '@/components/PageTitle';
import {
  dropPlace,
  otherDays,
  pinPlace,
  removePlace,
  renamePlace,
  upAndDown,
  writeNote,
} from '@/components/placeActions';
import { PlaceSearch } from '@/components/PlaceSearch';
import type { NewPlace } from '@/components/PlaceSearch';
import { Screen } from '@/components/Screen';
import { TextBox } from '@/components/TextBox';
import { useDayInView } from '@/components/useDayInView';
import { useScrollSpot } from '@/components/useScrollSpot';
import { changeTrips, useTrips } from '@/storage';
import { spacing, text, useColors } from '@/theme';
import {
  addStop,
  DAY_NOTE_LENGTH,
  dayCount,
  dayNote,
  findStop,
  hasLocation,
  newId,
  stopsOn,
} from '@/trips';
import type { Stop } from '@/trips';

/** A trip as one list: each day in order, then Maybe. */
export default function TripScreen() {
  const router = useRouter();
  const colors = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data } = useTrips();
  const distances = useDistances();
  const spot = useScrollSpot();
  const { scroller, goToTop, goBack } = spot;
  const [chosen, setChosen] = useState<Stop | null>(null);
  const [renaming, setRenaming] = useState<Stop | null>(null);
  const [noting, setNoting] = useState<number | null>(null);
  const [pinning, setPinning] = useState<Stop | null>(null);
  const [swipedId, setSwipedId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [newIds, setNewIds] = useState<string[]>([]);
  const trip = data.trips.find((other) => other.id === id);
  const days = trip ? daysOf(trip) : [null];
  const reading = useDayInView(days, spacing.m);
  const shownDay = dayOnMap(days, reading.day, (day) => stopsOn(data, id, day).some(hasLocation));
  useLastDayOnMap((day) => {
    if (day === shownDay || !days.includes(day)) return;
    const y = reading.goTo(day) - SEARCH_BAR - spacing.m;
    scroller.current?.scrollTo({ y, animated: false });
  });
  if (!trip) return <NoTrip />;

  function add(place: NewPlace, day: Day, message?: string) {
    const { name, latitude, longitude } = place;
    const stop = { id: newId(), tripId: id, name, latitude, longitude, day };
    reading.setDay(day);
    setNewIds([...newIds, stop.id]);
    void changeTrips((latest) => addStop(latest, stop), message);
  }

  function startPinning(stop: Stop) {
    setPinning(stop);
    goToTop();
  }

  /** Everything you can do with a place. Swiping and dragging are quicker ways, not the only ones. */
  function actionsFor(stop: Stop): Action[] {
    return [
      ...(hasLocation(stop) ? [] : [{ label: 'Add a pin', onPress: () => startPinning(stop) }]),
      { label: 'Rename', onPress: () => setRenaming(stop) },
      ...upAndDown(stop, stopsOn(data, id, stop.day).length),
      ...otherDays(stop, days, (other) => `Move to ${dayName(other)}`),
      { label: 'Remove', isDestructive: true, onPress: () => removePlace(stop) },
    ];
  }

  return (
    <Screen
      hasTrail
      scroller={scroller}
      onScroll={(y, viewport) => {
        spot.onScroll(y);
        reading.onScroll(y, viewport);
      }}
      left={<BackLink to="/" label="Trips" />}
      right={<Button label="Edit" onPress={() => router.push(`/trip/${id}/edit`)} />}
    >
      <PageTitle>{trip.name}</PageTitle>
      <Text style={[text.body, { color: colors.secondaryText }]}>
        {trip.startDate && trip.endDate
          ? `${dateRange(trip.startDate, trip.endDate)}, ${count(dayCount(trip), 'day')}`
          : 'No dates yet'}
      </Text>

      <PlaceSearch
        key={pinning?.id}
        trip={trip}
        pinning={pinning}
        whereIs={(place) => {
          const stop = findStop(data, id, place);
          if (!stop) return null;
          return stop.day === null ? 'Already in Maybe' : `Already on ${dayName(stop.day)}`;
        }}
        onAdd={(place, day) => add(place, day, `${place.name} added to ${dayName(day)}`)}
        onPin={(stop, place) => {
          setNewIds([...newIds, stop.id]);
          pinPlace(stop, place);
        }}
        onStart={goToTop}
        onEnd={() => {
          setPinning(null);
          goBack();
        }}
      >
        {data.stops.every((stop) => stop.tripId !== id) && (
          <Text style={[text.body, styles.hint, { color: colors.secondaryText }]}>
            Where to first? Search for a place, or type a name below.
          </Text>
        )}
        <DragList
          onMove={(stop, day, position) => {
            reading.setDay(day);
            dropPlace(stop, day, position);
          }}
          onDragging={(isOn) => {
            setIsDragging(isOn);
            setSwipedId(null);
          }}
          covered={SEARCH_BAR}
          onLayout={reading.onListLayout}
          style={styles.days}
        >
          {days.map((day) => (
            <View key={day} onLayout={(event) => reading.onDayLayout(day, event)}>
              <DaySection
                day={day}
                facts={dayFacts(trip, day, stopsOn(data, id, day), distances)}
                note={dayNote(data, id, day)}
                onNote={day === null ? undefined : () => setNoting(day)}
                stops={stopsOn(data, id, day)}
                days={days}
                swipedId={swipedId}
                onSwipe={setSwipedId}
                onAdd={(name) => add({ name, latitude: null, longitude: null }, day)}
                onChoose={(stop) => {
                  setChosen(stop);
                  reading.setDay(day);
                }}
              />
            </View>
          ))}
        </DragList>
        {shownDay !== undefined && (
          <CornerMap
            day={shownDay}
            stops={stopsOn(data, id, shownDay)}
            newIds={newIds}
            isHidden={isDragging}
            onOpen={() => router.push(`/trip/${id}/map?day=${dayInAddress(shownDay)}`)}
          />
        )}
      </PlaceSearch>

      {chosen && (
        <ActionSheet
          title={chosen.name}
          actions={actionsFor(chosen)}
          onClose={() => setChosen(null)}
        />
      )}
      {renaming && (
        <TextBox
          title="Rename"
          accessibilityLabel={`Rename ${renaming.name}`}
          field="Name"
          value={renaming.name}
          onSave={(name) => renamePlace(renaming, name)}
          onClose={() => setRenaming(null)}
        />
      )}
      {noting !== null && (
        <TextBox
          title={`${dayName(noting)} note`}
          field="Note"
          example="Beach day"
          value={dayNote(data, id, noting)}
          limit={DAY_NOTE_LENGTH}
          canBeEmpty
          onSave={(note) => writeNote(id, noting, note)}
          onClose={() => setNoting(null)}
        />
      )}
    </Screen>
  );
}

/** About how much of the top of the page the search field covers, in points. */
const SEARCH_BAR = 60;

const styles = StyleSheet.create({
  hint: { marginVertical: spacing.s },
  days: { gap: spacing.m, marginTop: spacing.s },
});
