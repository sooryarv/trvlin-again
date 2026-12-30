import { useEffect, useRef, useState } from 'react';
import type { ComponentRef, RefObject } from 'react';
import type { LayoutChangeEvent, View } from 'react-native';

import { dayName } from './dayNames';
import type { Day } from './dayNames';
import { partInView } from './sheetHeights';

/** Scrolling has stopped once it's been quiet for this long, in milliseconds. */
const IDLE = 140;

/**
 * Which day of a list someone is reading, on a page with other things above and below the list.
 * What's above it can grow or fold, so the list's own place is looked up each time.
 */
export function useDayInView(
  days: Day[],
  list: RefObject<ComponentRef<typeof View> | null>,
  gap: number,
) {
  const [read, setRead] = useState<Day>(days[0]);
  const heights = useRef<Record<string, number>>({});
  const idle = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** Where the page was sent, until someone scrolls away from there. Or that it's on its way. */
  const sentTo = useRef<number | 'moving' | null>(null);
  useEffect(() => () => clearTimeout(idle.current), []);

  function onScroll(y: number, viewport: number) {
    if (sentTo.current === 'moving') sentTo.current = y;
    if (sentTo.current === y) return;
    sentTo.current = null;
    clearTimeout(idle.current);
    idle.current = setTimeout(() => {
      const parts = days.map((day) => (heights.current[dayName(day)] ?? 0) + gap);
      setRead(days[partInView(parts, y - (list.current?.offsetTop ?? 0), viewport)]);
    }, IDLE);
  }

  /** Picks a day, and answers how far down the page it is. Scrolling there won't change the pick. */
  function goTo(day: Day) {
    clearTimeout(idle.current);
    sentTo.current = 'moving';
    setRead(day);
    return days
      .slice(0, days.indexOf(day))
      .reduce<number>(
        (sum, before) => sum + (heights.current[dayName(before)] ?? 0) + gap,
        list.current?.offsetTop ?? 0,
      );
  }

  return {
    goTo,
    // The trip may have become shorter.
    day: days.includes(read) ? read : days[0],
    setDay: setRead,
    onScroll,
    onDayLayout: (day: Day, { nativeEvent }: LayoutChangeEvent) => {
      heights.current[dayName(day)] = nativeEvent.layout.height;
    },
  };
}
