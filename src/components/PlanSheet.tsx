import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spacing } from '@/theme';
import { dayNote, stopsOn } from '@/trips';
import type { Stop, Trip, TripData } from '@/trips';

import { dayFacts, dayName, daysOf } from './dayNames';
import { useDistances } from './distances';
import type { Day } from './dayNames';
import { DaySection } from './DaySection';
import { DayTabs } from './DayTabs';
import { DragList } from './DragList';
import { dropPlace } from './placeActions';
import type { Scroller } from './Screen';
import { Sheet } from './Sheet';
import { partInView } from './sheetHeights';
import type { SheetSize } from './sheetHeights';
import { useReduceMotion } from './useReduceMotion';

type Props = {
  data: TripData;
  trip: Trip;
  /** The day on the map, and the place picked on it. */
  day: Day;
  chosenId: string | null;
  onDay: (day: Day) => void;
  onChoose: (stop: Stop) => void;
  /** Told how much of the map is covered, and the least that ever is. */
  onSettle: (height: number, smallest: number) => void;
  isLeaving: boolean;
};

/** Scrolling has stopped once it's been quiet for this long, in milliseconds. */
const IDLE = 140;

/** About how tall one place is in the list. */
const ROW = 60;

/** The space above each day, so they read as separate cards. */
const GAP = spacing.m;

/** The height you left it at, until the app is closed. */
let lastSize: SheetSize = 'small';

/**
 * The whole trip as a list you can pull up over the map. The two follow each
 * other: scroll to a day and the map shows it, or pick a day and the list goes there.
 */
export function PlanSheet({
  data,
  trip,
  day,
  chosenId,
  onDay,
  onChoose,
  onSettle,
  isLeaving,
}: Props) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const distances = useDistances();
  const [size, setSize] = useState(lastSize);
  const [swipedId, setSwipedId] = useState<string | null>(null);
  const days = daysOf(trip);

  const scroller = useRef<Scroller>(null);
  /** How tall each day is, where its places begin, and how tall each place is. */
  const heights = useRef<Record<string, number>>({});
  const starts = useRef<Record<string, number>>({});
  const rows = useRef<Record<string, number>>({});
  const view = useRef({ offset: 0, height: 0 });
  /** Whether the list should stay at the chosen day. True until someone scrolls it by hand. */
  const isHeld = useRef(true);
  /** Whether the list is moving because of a person, and not because of us or a new height. */
  const isByHand = useRef(false);
  const idle = useRef<ReturnType<typeof setTimeout>>(undefined);

  const topOf = (wanted: Day) =>
    days
      .slice(0, days.indexOf(wanted))
      .reduce<number>((sum, before) => sum + (heights.current[dayName(before)] ?? 0), 0);

  /** How far down its day a place is. Added up each time, because places can change order. */
  function rowIn(wanted: Day, stopId: string | null) {
    const stops = stopsOn(data, trip.id, wanted);
    const index = stops.findIndex((stop) => stop.id === stopId);
    if (index < 0) return undefined;
    return stops
      .slice(0, index)
      .reduce(
        (sum, before) => sum + (rows.current[before.id] ?? 0),
        starts.current[dayName(wanted)] ?? 0,
      );
  }

  function resize(next: SheetSize) {
    // Too small to scroll by hand, so go back to showing the chosen day.
    if (next === 'small') isHeld.current = true;
    setSize(next);
  }

  function goTo(wanted: Day, stopId: string | null, canSlide: boolean) {
    isByHand.current = false;
    const row = rowIn(wanted, stopId);
    // A place gets the top spot when the pane is small, and otherwise keeps some company above it.
    const above = size === 'small' ? 0 : ROW;
    const start = GAP - spacing.s;
    const y = row === undefined ? start : Math.max(start, GAP + row - above);
    // The small strip shows one thing at a time, so sliding there would only be a wait.
    const animated = canSlide && !reduceMotion && size !== 'small';
    scroller.current?.scrollTo({ y: topOf(wanted) + y, animated });
  }

  /** Called whenever something in the list changes size, which can move everything below it. */
  function hold() {
    isByHand.current = false;
    if (isHeld.current) goTo(day, chosenId, false);
  }

  // A pin tapped on the map brings its place into view, unless it's there already.
  const showChosen = useEffectEvent(() => {
    if (chosenId === null) return;
    const top = topOf(day) + GAP + (rowIn(day, chosenId) ?? 0) - view.current.offset;
    if (size !== 'small' && top >= 0 && top < view.current.height - ROW) return;
    goTo(day, chosenId, true);
  });
  useEffect(() => showChosen(), [chosenId]);
  useEffect(() => {
    lastSize = size;
  }, [size]);
  useEffect(() => () => clearTimeout(idle.current), []);

  const byHand = () => {
    isByHand.current = true;
  };

  function scrolled({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) {
    view.current.offset = nativeEvent.contentOffset.y;
    if (!isByHand.current) return;
    isHeld.current = false;
    clearTimeout(idle.current);
    idle.current = setTimeout(() => {
      const parts = days.map((other) => heights.current[dayName(other)] ?? 0);
      const read = days[partInView(parts, view.current.offset, view.current.height)];
      if (read !== day) onDay(read);
    }, IDLE);
  }

  return (
    <Sheet
      size={size}
      onResize={resize}
      onSettle={onSettle}
      isLeaving={isLeaving}
      header={
        <DayTabs
          days={days}
          day={day}
          onPick={(picked) => {
            clearTimeout(idle.current);
            isHeld.current = true;
            onDay(picked);
            goTo(picked, null, true);
          }}
        />
      }
    >
      <ScrollView
        ref={scroller}
        scrollEnabled={size !== 'small'}
        scrollEventThrottle={50}
        onScroll={scrolled}
        onTouchMove={byHand}
        // A mouse or trackpad, which React Native's own types don't know about.
        {...({ onWheel: byHand } as object)}
        onLayout={({ nativeEvent }) => {
          view.current.height = nativeEvent.layout.height;
          hold();
        }}
        contentContainerStyle={{ paddingHorizontal: spacing.m }}
      >
        <DragList
          canDrag={size !== 'small'}
          onMove={dropPlace}
          onDragging={() => {
            setSwipedId(null);
            // Dropping a place somewhere shouldn't take the list back to the chosen day.
            isHeld.current = false;
          }}
        >
          {days.map((other) => (
            <View
              key={other}
              onLayout={({ nativeEvent }) => {
                heights.current[dayName(other)] = nativeEvent.layout.height;
                hold();
              }}
              // The last day also clears the Home bar.
              style={{
                paddingTop: GAP,
                paddingBottom: other === null ? insets.bottom + spacing.m : 0,
              }}
            >
              <DaySection
                day={other}
                facts={dayFacts(trip, other, stopsOn(data, trip.id, other), distances)}
                note={dayNote(data, trip.id, other)}
                stops={stopsOn(data, trip.id, other)}
                days={days}
                swipedId={swipedId}
                onSwipe={setSwipedId}
                chosenId={chosenId}
                onChoose={(stop) => {
                  onChoose(stop);
                  // At its tallest the pane hides the map, so make room to see the place.
                  if (size === 'tall') resize('half');
                }}
                onListStart={(y) => (starts.current[dayName(other)] = y)}
                onRowLayout={(stop, height) => (rows.current[stop.id] = height)}
              />
            </View>
          ))}
        </DragList>
      </ScrollView>
    </Sheet>
  );
}
