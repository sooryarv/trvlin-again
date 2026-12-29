import { useRef, useState } from 'react';
import type { ComponentRef, Ref } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { paperMarks } from '@/paper';
import { spacing, text, textSize, useColors } from '@/theme';
import { dayCount, daysBetween, groupOf } from '@/trips';
import type { DateText, Trip } from '@/trips';

import { count, dateRange } from './dateRange';
import { Cross } from './GroupMark';
import { useReduceMotion } from './useReduceMotion';
import { useTear } from './useTear';

type Props = {
  trip: Trip;
  places: number;
  today: DateText;
  /** For the ticket moment. `whole` is a pass whose trip is over but that still has its stub. */
  ticket?: 'whole' | 'torn';
};

type ViewRef = Ref<ComponentRef<typeof View>>;

/**
 * A trip as a travel pass. Its shape shows its group: a red stub for a trip
 * that's on, a countdown for one that's coming, a dashed outline for an idea,
 * and a torn, stamped pass for one that's over.
 */
export function TripPass({ trip, places, today, ticket }: Props) {
  const colors = useColors();
  // With large text the stub no longer fits beside the main part and drops below it.
  const [stacked, setStacked] = useState(false);
  const pass = useRef<ComponentRef<typeof View>>(null);
  const torn = useRef<ComponentRef<typeof View>>(null);
  const stamp = useRef<ComponentRef<typeof View>>(null);
  const isTorn = ticket === 'torn';
  useTear({ pass, stub: torn, stamp }, isTorn, stacked);

  // Until it's torn, a pass looks the way it did on the last day of the trip.
  const lastDay = trip.endDate ?? today;
  const day = ticket === 'whole' ? lastDay : today;
  const group = groupOf(trip, day);
  const stub = stubFor(trip, ticket ? lastDay : today);
  const [isIdea, isPast] = [group === 'possible', group === 'past'];
  const isRed = group === 'now' || isTorn;

  const line = { borderColor: isIdea ? colors.secondaryText : colors.line };
  const paper = { backgroundColor: isIdea ? colors.background : colors.card };
  const outline = isIdea && styles.dashed;
  const stubText = isRed ? colors.onAccent : colors.text;

  return (
    <View ref={pass} style={styles.pass}>
      <View
        {...paperMarks.card}
        style={[styles.main, line, paper, outline, stacked ? styles.mainAbove : styles.mainBeside]}
      >
        <View style={styles.top}>
          <Text role="heading" aria-level={3} style={[text.title, { color: colors.text }]}>
            {trip.name}
          </Text>
          {/* It's there before it lands, but out of sight, so nothing has to move for it. */}
          {(isPast || ticket) && <Stamp ref={stamp} isHidden={!isPast} />}
        </View>
        <Trail trip={trip} today={day} />
        <View style={styles.details}>
          {trip.startDate && trip.endDate && (
            <Detail label="Dates" value={dateRange(trip.startDate, trip.endDate)} />
          )}
          <Detail label="Places" value={String(places)} />
        </View>
        {isPast && <TornEdge below={stacked} />}
        {!isPast && <Notches side={stacked ? 'bottom' : 'right'} line={line.borderColor} />}
      </View>

      {/* A past pass keeps the empty space where its stub was. */}
      <View
        {...(stub && paperMarks.card)}
        onLayout={({ nativeEvent }) => setStacked(nativeEvent.layout.y > 1)}
        style={styles.stub}
      >
        {stub && (
          <View
            ref={torn}
            aria-hidden={isTorn}
            style={[
              styles.stubPaper,
              line,
              paper,
              outline,
              stacked ? styles.stubBelow : styles.stubBeside,
              isRed && { backgroundColor: colors.accent, borderColor: colors.accent },
              // The line you'd tear along.
              stacked ? { borderTopColor: colors.line } : { borderLeftColor: colors.line },
              isTorn && styles.gone,
            ]}
          >
            <Text style={[text.footnote, { color: isRed ? stubText : colors.secondaryText }]}>
              {stub.label}
            </Text>
            <Text style={[text.headline, { color: stubText }]}>{stub.value}</Text>
            <Notches side={stacked ? 'top' : 'left'} line={line.borderColor} over={2} />
          </View>
        )}
      </View>
    </View>
  );
}

/** What the stub says. A past trip has none, because it's been torn off. */
function stubFor(trip: Trip, today: DateText) {
  const group = groupOf(trip, today);
  if (group === 'past') return null;
  if (!trip.startDate || group === 'possible') return { label: 'Dates', value: 'Open' };
  const days = daysBetween(today, trip.startDate);
  if (group === 'upcoming') return { label: 'In', value: count(days, 'day') };
  return { label: 'Day', value: `${1 - days} of ${dayCount(trip)}` };
}

/** The dashed trail, inked in as far as the trip has got, with an X where it ends. */
function Trail({ trip, today }: { trip: Trip; today: DateText }) {
  const colors = useColors();
  const reduceMotion = useReduceMotion();
  const length = dayCount(trip);
  const daysDone = trip.startDate ? daysBetween(trip.startDate, today) + 0.5 : 0;
  const done = length ? Math.max(0, Math.min(1, daysDone / length)) : 0;

  return (
    <View aria-hidden style={styles.trail}>
      <View style={styles.trailLine}>
        <View style={[styles.dashes, { borderColor: colors.line }]} />
        {done > 0 && (
          <View
            style={[
              styles.ink,
              { width: `${done * 100}%`, backgroundColor: colors.accent },
              !reduceMotion && styles.glides,
            ]}
          >
            <View style={[styles.here, { backgroundColor: colors.accent }]} />
          </View>
        )}
      </View>
      {length > 0 && <Cross size={12} color={colors.accent} />}
    </View>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  const colors = useColors();

  return (
    <View style={styles.detail}>
      <Text style={[text.footnote, { color: colors.secondaryText }]}>{label}</Text>
      <Text style={[text.body, { color: colors.text }]}>{value}</Text>
    </View>
  );
}

function Stamp({ ref, isHidden }: { ref: ViewRef; isHidden: boolean }) {
  const { accent } = useColors();

  return (
    <View
      ref={ref}
      aria-hidden={isHidden}
      style={[styles.stamp, { borderColor: accent }, isHidden && styles.gone]}
    >
      <Text style={[text.footnote, styles.stampText, { color: accent, borderColor: accent }]}>
        Visited
      </Text>
    </View>
  );
}

type Side = 'left' | 'right' | 'top' | 'bottom';

/** Bites out of the two corners where the parts meet. `over` is the width of the line they cover. */
function Notches({ side, line, over = 1 }: { side: Side; line: string; over?: number }) {
  const { background } = useColors();
  const isRow = side === 'left' || side === 'right';
  const ends: Side[] = isRow ? ['top', 'bottom'] : ['left', 'right'];

  return ends.map((end) => (
    <View key={end} style={[styles.notchArea, { [side]: -over, [end]: -1 }]}>
      <View
        style={[
          styles.notch,
          { [side]: -NOTCH, [end]: -NOTCH, backgroundColor: background, borderColor: line },
        ]}
      />
    </View>
  ));
}

/** Small round bites along the edge where the stub used to be. */
function TornEdge({ below }: { below: boolean }) {
  const { background } = useColors();

  return (
    <View style={[styles.torn, below ? styles.tornBelow : styles.tornBeside]}>
      {Array.from({ length: 60 }, (_, index) => (
        <View key={index} style={[styles.bite, { backgroundColor: background }]} />
      ))}
    </View>
  );
}

const NOTCH = 8;
const CORNER = 14;

const styles = StyleSheet.create({
  // Wrapping is what drops the stub below when the two parts don't fit side by side.
  pass: { flexDirection: 'row', flexWrap: 'wrap' },
  main: {
    flexGrow: 999,
    flexShrink: 1,
    flexBasis: textSize(190),
    paddingHorizontal: spacing.m,
    paddingVertical: 14,
    borderWidth: 1,
    borderRadius: CORNER,
  },
  mainBeside: { borderRightWidth: 0, borderTopRightRadius: 0, borderBottomRightRadius: 0 },
  mainAbove: { borderBottomWidth: 0, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  dashed: { borderStyle: 'dashed' },
  top: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: 10,
    rowGap: 6,
  },
  details: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.l, rowGap: spacing.xs },
  // Very long dates in very large text go onto a second line.
  detail: { flexShrink: 1 },
  stub: { flexGrow: 1, flexShrink: 0, flexBasis: textSize(104) },
  stubPaper: { flexGrow: 1, borderWidth: 1, borderRadius: CORNER },
  gone: { opacity: 0 },
  stubBeside: {
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderLeftWidth: 2,
    borderLeftStyle: 'dashed',
    borderTopLeftRadius: 0,
    borderBottomLeftRadius: 0,
  } as object,
  stubBelow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    columnGap: spacing.s,
    paddingHorizontal: spacing.m,
    paddingVertical: 10,
    borderTopWidth: 2,
    borderTopStyle: 'dashed',
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
  } as object,
  trail: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 14, marginVertical: spacing.s },
  trailLine: { flex: 1, justifyContent: 'center', height: 14 },
  dashes: { borderTopWidth: 2, borderStyle: 'dashed' },
  ink: { position: 'absolute', height: 3, borderRadius: 2, alignItems: 'flex-end', justifyContent: 'center' },
  // Only the website knows this style. When a trip ends, the line runs on to its X.
  glides: { transitionProperty: 'width', transitionDuration: '500ms' } as object,
  here: { width: 11, height: 11, borderRadius: 6 },
  stamp: {
    marginHorizontal: spacing.xs,
    padding: 1,
    borderWidth: 1,
    borderRadius: 7,
    transform: [{ rotate: '-9deg' }],
  },
  stampText: {
    paddingHorizontal: 6,
    borderWidth: 2,
    borderRadius: 5,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  notchArea: { position: 'absolute', width: NOTCH + 2, height: NOTCH + 1, overflow: 'hidden' },
  notch: {
    position: 'absolute',
    width: NOTCH * 2,
    height: NOTCH * 2,
    borderWidth: 1,
    borderRadius: NOTCH,
  },
  torn: { position: 'absolute', gap: 2, overflow: 'hidden' },
  tornBeside: { top: -1, bottom: -1, right: -4 },
  tornBelow: { left: -1, right: -1, bottom: -4, flexDirection: 'row' },
  bite: { width: 7, height: 7, borderRadius: 4, flexShrink: 0 },
});
