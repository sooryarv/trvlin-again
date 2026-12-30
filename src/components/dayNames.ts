import { dateOfDay, dayCount, inUnit, trailKm } from '@/trips';
import type { Distances, Stop, Trip } from '@/trips';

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

/**
 * The day a map should show for the one someone is reading. A day without pins has
 * nothing to see, so it's the last one before it that does, or else the first after.
 */
export function dayOnMap(days: Day[], read: Day, hasPins: (day: Day) => boolean): Day | undefined {
  const upToHere = days.slice(0, days.indexOf(read) + 1);
  // Maybe is null, so `??` would take it for "nothing found".
  return upToHere.some(hasPins) ? upToHere.findLast(hasPins) : days.find(hasPins);
}

/** How a day is written in the address of its map. */
export function dayInAddress(day: Day): string {
  return String(day ?? 'maybe');
}

/** The other way round. Anything that isn't a number is Maybe. */
export function dayFromAddress(address: string | undefined): Day {
  return Number(address) || null;
}

/** A day with its date, for picking one from a list: "Day 1 · Wed 12 May". */
export function dayLabel(trip: Trip, day: Day): string {
  const date = day === null ? null : dateOfDay(trip, day);
  return date ? `${dayName(day)} · ${weekday(date)}` : dayName(day);
}

/** What to know about a day. `length` is how long its trail is, or null if it hasn't got one. */
export type Facts = { when: string; length: string | null; unit: Distances };

export function dayFacts(trip: Trip, day: Day, stops: Stop[], unit: Distances): Facts {
  if (day === null) return { when: 'Not on a day yet', length: null, unit };
  const length = inUnit(trailKm(stops), unit).toFixed(1);
  return { when: weekday(dateOfDay(trip, day)!), length: length === '0.0' ? null : length, unit };
}

/** The same in words: "Wed 12 May · 3.6 km in a straight line". */
export function factsText({ when, length, unit }: Facts): string {
  return length === null ? when : `${when} · ${straightLine(length, unit)}`;
}

/** Every distance says it isn't a real route. */
export function straightLine(length: string, unit: Distances): string {
  return `${length} ${unit} in a straight line`;
}
