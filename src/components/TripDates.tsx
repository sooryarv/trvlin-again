import { useLayoutEffect, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { paperMarks } from '@/paper';
import { changeTrips, useTrips } from '@/storage';
import { MIN_TOUCH, spacing, text, useColors } from '@/theme';
import { dayCount, editTrip, leftOverStops, today } from '@/trips';
import type { Dates, Trip, TripData } from '@/trips';

import { Button } from './Button';
import { DateBoxes } from './DateBoxes';
import { count, dateRange } from './dateRange';
import { PenIcon } from './icons';
import { useGlide } from './useGlide';
import { useNextTap } from './useNextTap';

const NO_DATES: Dates = { startDate: null, endDate: null };

/**
 * When a trip is. Without dates it's two boxes, and with them it's one line that opens into
 * those boxes. A new date counts right away, so there's nothing to save. The boxes fold when
 * you tap Done or anything else on the page.
 */
export function TripDates({ trip }: { trip: Trip }) {
  const colors = useColors();
  const { data } = useTrips();
  /** What the boxes say while they're open. */
  const [open, setOpen] = useState<Dates | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  /** The trips from before the boxes opened, and what the last date has made of them. */
  const edit = useRef<{ from: TripData; to: TripData } | null>(null);
  const area = useRef<ComponentRef<typeof View>>(null);
  const boxes = useRef<ComponentRef<typeof View>>(null);
  const line = useRef<ComponentRef<typeof View>>(null);
  const focusNext = useRef<typeof boxes | null>(null);
  const remember = useGlide(area);
  useNextTap(open, area, () => show(null));

  // The button you tapped is gone, so VoiceOver and keyboards go on with what took its place.
  useLayoutEffect(() => {
    focusNext.current?.current?.focus();
    focusNext.current = null;
  }, [open]);

  function show(dates: Dates | null) {
    remember();
    setOpen(dates);
    setProblem(null);
    if (!dates) edit.current = null;
  }

  /** On the way to the right date you may pass a shorter trip. Its places stay where they were. */
  const before = (latest: TripData) => (edit.current?.to === latest ? edit.current.from : latest);

  function save(dates: Dates, message: string | null = null) {
    const { length } = leftOverStops(before(data), trip.id, dates);
    show(dates);
    void changeTrips(
      (latest) => {
        const from = before(latest);
        const to = editTrip(from, trip.id, dates, today());
        edit.current = { from, to };
        return to;
      },
      length ? `${count(length, 'place')} moved to Maybe` : message,
    );
  }

  const { startDate, endDate } = open ?? trip;
  if (!open && startDate && endDate) {
    const words = `${dateRange(startDate, endDate)}, ${count(dayCount(trip), 'day')}`;
    return (
      <View ref={area}>
        <Pressable
          {...paperMarks.words}
          ref={line}
          role="button"
          aria-label={`${words}. Change dates`}
          onPress={() => {
            focusNext.current = boxes;
            show({ startDate, endDate });
          }}
          style={({ pressed }) => [styles.line, pressed && styles.pressed]}
        >
          <Text style={[text.body, styles.words, { color: colors.secondaryText }]}>{words}</Text>
          <PenIcon color={colors.accent} />
        </Pressable>
      </View>
    );
  }

  return (
    <View ref={area} style={styles.area}>
      <View ref={boxes} role="group" aria-label="Dates" tabIndex={-1} style={styles.boxes}>
        <DateBoxes dates={{ startDate, endDate }} onChange={save} onProblem={setProblem} />
      </View>
      {startDate && (
        <View {...paperMarks.words} style={styles.below}>
          <Text
            role="status"
            style={[
              text.body,
              styles.days,
              { color: problem ? colors.accent : colors.secondaryText },
            ]}
          >
            {problem ?? count(dayCount({ startDate, endDate }), 'day')}
          </Text>
          <Button label="Remove dates" onPress={() => save(NO_DATES, 'Dates removed')} />
          <Button
            label="Done"
            bold
            onPress={() => {
              focusNext.current = line;
              show(null);
            }}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  area: { marginTop: spacing.s },
  // The app moves the focus here itself, so it needs no ring.
  boxes: { ...({ outlineStyle: 'none' } as object) },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.s,
    maxWidth: '100%',
    minHeight: MIN_TOUCH,
    marginVertical: -spacing.s,
  },
  words: { flexShrink: 1 },
  below: {
    flexDirection: 'row',
    // With large text, the buttons get their own line.
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'flex-end',
    columnGap: spacing.l,
  },
  days: { flexGrow: 1, flexShrink: 1, paddingLeft: spacing.xs },
  pressed: { opacity: 0.6 },
});
