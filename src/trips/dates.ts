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

/** Today where the reader is, not in London. */
export function today(now = new Date()): DateText {
  const two = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

/** How many days from one date to another. The same date is 0. */
export function daysBetween(from: DateText, to: DateText): number {
  return toDays(to) - toDays(from);
}

type Dates = Pick<Trip, 'startDate' | 'endDate'>;

/** How many days a trip lasts, counting both ends. A trip without dates has none yet. */
export function dayCount({ startDate, endDate }: Dates): number {
  return startDate && endDate ? daysBetween(startDate, endDate) + 1 : 0;
}

/** The date of day 1, day 2 and so on. */
export function dateOfDay({ startDate }: Dates, day: number): DateText | null {
  return startDate ? fromDays(toDays(startDate) + day - 1) : null;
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
