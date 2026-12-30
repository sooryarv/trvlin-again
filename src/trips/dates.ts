import type { DateText, Trip } from './types';

const DAY = 24 * 60 * 60 * 1000;

/** Whole days since 1970. It's only used for counting, so time zones never matter. */
const toDays = (date: DateText) => Date.parse(`${date}T00:00:00Z`) / DAY;
const fromDays = (days: number): DateText => new Date(days * DAY).toISOString().slice(0, 10);

/** Whether this is a real date written as `YYYY-MM-DD`. 30 February isn't. */
export function isDate(text: unknown): text is DateText {
  if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const days = toDays(text);
  return !Number.isNaN(days) && fromDays(days) === text;
}

/** Whether this is a month written as `YYYY-MM`, or only a year. */
export const isMonth = (text: unknown): text is string =>
  typeof text === 'string' && /^\d{4}(-(0[1-9]|1[0-2]))?$/.test(text);

/** Today where the reader is, not in London. */
export function today(now = new Date()): DateText {
  const two = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

/** How many days from one date to another. The same date is 0. */
export function daysBetween(from: DateText, to: DateText): number {
  return toDays(to) - toDays(from);
}

export type Dates = Pick<Trip, 'startDate' | 'endDate'>;

/** The date some days later, or earlier with a minus number. */
export function addDays(date: DateText, days: number): DateText {
  return fromDays(toDays(date) + days);
}

/** How many days a trip lasts, counting both ends. A trip without dates has none yet. */
export function dayCount({ startDate, endDate }: Dates): number {
  return startDate && endDate ? daysBetween(startDate, endDate) + 1 : 0;
}

/** The date of day 1, day 2 and so on. */
export function dateOfDay({ startDate }: Dates, day: number): DateText | null {
  return startDate ? addDays(startDate, day - 1) : null;
}

/**
 * Picks a new start date. The end moves with it, so the trip keeps its length,
 * just like moving an event in a calendar. Clearing one date clears both.
 */
export function withStart(dates: Dates, startDate: DateText | null): Dates {
  if (!startDate) return { startDate: null, endDate: null };
  return { startDate, endDate: addDays(startDate, Math.max(0, dayCount(dates) - 1)) };
}

/** The order the groups appear in. */
export const TRIP_GROUPS = ['now', 'upcoming', 'possible', 'past'] as const;
export type TripGroup = (typeof TRIP_GROUPS)[number];

/** Worked out from the dates each time and never saved, so it can't go out of date. */
export function groupOf({ startDate, endDate }: Dates, on: DateText): TripGroup {
  if (!startDate || !endDate) return 'possible';
  // Dates written as year-month-day sort correctly as plain text.
  if (endDate < on) return 'past';
  if (startDate > on) return 'upcoming';
  return 'now';
}

type Group = { group: TripGroup; trips: Trip[] };

/**
 * Sorts trips into their groups and leaves out the empty ones. The soonest trip
 * comes first, except in Past, where the latest does. Trips without dates stay
 * in the order they were added.
 */
export function groupTrips(trips: Trip[], on: DateText): Group[] {
  return TRIP_GROUPS.map((group) => {
    const members = trips.filter((trip) => groupOf(trip, on) === group);
    const byStart = (a: Trip, b: Trip) => (a.startDate ?? '').localeCompare(b.startDate ?? '');
    members.sort(group === 'past' ? (a, b) => byStart(b, a) : byStart);
    return { group, trips: members };
  }).filter(({ trips: members }) => members.length > 0);
}
