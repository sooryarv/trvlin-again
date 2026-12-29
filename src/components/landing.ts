import type { Day } from './dayNames';

/** A day in the list: where its places begin, and the top and bottom of each one. */
export type DayRows = { day: Day; top: number; rows: { top: number; bottom: number }[] };
/** A spot a place can land in: before the place at `index`, or after the last one. */
export type Landing = { day: Day; index: number; top: number };

/**
 * Every spot a place could land in, on any day, and where its top would then be.
 * Lifting a place out moves everything below it up, so spots further down are
 * one place higher than they look.
 */
export function landings(days: DayRows[], place: { top: number; height: number }): Landing[] {
  return days.flatMap(({ day, top, rows }) =>
    [rows[0]?.top ?? top, ...rows.map(({ bottom }) => bottom)].map((edge, index) => {
      const isBelow = edge > place.top + place.height / 2;
      return { day, index, top: isBelow ? edge - place.height : edge };
    }),
  );
}

/** The spot closest to a height, or null if there are none. */
export function closest(spots: Landing[], top: number): Landing | null {
  return spots.reduce<Landing | null>(
    (best, spot) => (best && Math.abs(best.top - top) <= Math.abs(spot.top - top) ? best : spot),
    null,
  );
}

type Place = { day: Day; position: number };

/** Where a place ends up if it lands in a spot, or null if that's where it already is. */
export function moveTo(from: Place, { day, index }: Omit<Landing, 'top'>): Place | null {
  if (day !== from.day) return { day, position: index };
  // The spot was counted with the place itself still in the list.
  const position = index > from.position ? index - 1 : index;
  return position === from.position ? null : { day, position };
}
