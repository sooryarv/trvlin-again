import { useEffect, useRef, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';

import { dayName } from './dayNames';
import type { Day } from './dayNames';
import { partInView } from './sheetHeights';

/** Scrolling has stopped once it's been quiet for this long, in milliseconds. */
const IDLE = 140;

/** Which day of a list someone is reading, on a page with other things above and below the list. */
export function useDayInView(days: Day[], gap: number) {
  const [read, setRead] = useState<Day>(days[0]);
  const top = useRef(0);
  const heights = useRef<Record<string, number>>({});
  const idle = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(idle.current), []);

  function onScroll(y: number, viewport: number) {
    clearTimeout(idle.current);
    idle.current = setTimeout(() => {
      const parts = days.map((day) => (heights.current[dayName(day)] ?? 0) + gap);
      setRead(days[partInView(parts, y - top.current, viewport)]);
    }, IDLE);
  }

  return {
    // The trip may have become shorter.
    day: days.includes(read) ? read : days[0],
    setDay: setRead,
    onScroll,
    onListLayout: ({ nativeEvent }: LayoutChangeEvent) => {
      top.current = nativeEvent.layout.y;
    },
    onDayLayout: (day: Day, { nativeEvent }: LayoutChangeEvent) => {
      heights.current[dayName(day)] = nativeEvent.layout.height;
    },
  };
}
