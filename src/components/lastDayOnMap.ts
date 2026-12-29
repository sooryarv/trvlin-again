import { useEffect, useEffectEvent } from 'react';

import type { Day } from './dayNames';

const listeners = new Set<(day: Day) => void>();

/** Called when someone leaves the full-screen map, with the day they were looking at. */
export function leaveMapOn(day: Day) {
  listeners.forEach((listener) => listener(day));
}

/** For the page behind the map, so it can be on that day before it's seen again. */
export function useLastDayOnMap(onLeave: (day: Day) => void) {
  const leave = useEffectEvent(onLeave);
  useEffect(() => {
    const listener = (day: Day) => leave(day);
    listeners.add(listener);
    return () => void listeners.delete(listener);
  }, []);
}
