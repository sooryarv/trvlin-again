import { dateOfDay, dayCount, trailKm } from '@/trips';
import type { Stop, Trip } from '@/trips';

import { weekday } from './dateRange';

/** A day of the trip, counting from 1. Null is Maybe. */
export type Day = Stop['day'];

/** Every list in a trip, in the order they're shown: each day, then Maybe. */
export function daysOf(trip: Trip): Day[] {
  return [...Array.from({ length: dayCount(trip) }, (_, index) => index + 1), null];
}

export function dayName(day: Day): string {
  return day === null ? 'Maybe' : `Day ${day}`;
}

/** A day with its date, for picking one from a list: "Day 1 · Wed 12 May". */
export function dayLabel(trip: Trip, day: Day): string {
  const date = day === null ? null : dateOfDay(trip, day);
  return date ? `${dayName(day)} · ${weekday(date)}` : dayName(day);
}

/** What to know about a day: "Wed 12 May · 3.6 km in a straight line". */
export function dayNote(trip: Trip, day: Day, stops: Stop[]): string {
  if (day === null) return 'Not on a day yet';
  const date = weekday(dateOfDay(trip, day)!);
  const km = trailKm(stops).toFixed(1);
  return km === '0.0' ? date : `${date} · ${km} km in a straight line`;
}
