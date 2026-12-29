import { useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { MIN_TOUCH, spacing, text, useColors } from '@/theme';

import { dayName } from './dayNames';
import type { Day } from './dayNames';
import type { Scroller } from './Screen';
import { useReduceMotion } from './useReduceMotion';

type Props = { days: Day[]; day: Day; onPick: (day: Day) => void };

/** One button for each day of a trip, then Maybe. The chosen one stays in view. */
export function DayTabs({ days, day, onPick }: Props) {
  const colors = useColors();
  const reduceMotion = useReduceMotion();
  const scroller = useRef<Scroller>(null);
  const lefts = useRef<Record<string, number>>({});

  useEffect(() => {
    // Leaves a bit of the day before in view, so it's clear there are more.
    const left = (lefts.current[dayName(day)] ?? 0) - 72;
    scroller.current?.scrollTo({ x: Math.max(0, left), animated: !reduceMotion });
  }, [day, reduceMotion]);

  return (
    <ScrollView
      ref={scroller}
      horizontal
      showsHorizontalScrollIndicator={false}
      role="tablist"
      style={styles.scroller}
      contentContainerStyle={styles.tabs}
    >
      {days.map((other) => {
        const isShown = other === day;
        return (
          <Pressable
            key={other}
            role="tab"
            aria-selected={isShown}
            onLayout={({ nativeEvent }) => (lefts.current[dayName(other)] = nativeEvent.layout.x)}
            onPress={() => onPick(other)}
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
  );
}

const styles = StyleSheet.create({
  scroller: { flexGrow: 0 },
  tabs: { gap: spacing.xs, paddingHorizontal: spacing.s, paddingBottom: spacing.xs },
  tab: {
    justifyContent: 'center',
    minHeight: MIN_TOUCH,
    paddingHorizontal: spacing.m,
    borderRadius: 14,
  },
});
