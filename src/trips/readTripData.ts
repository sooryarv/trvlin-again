import { isDate } from './dates';
import { tidy } from './trips';
import { FORMAT_VERSION } from './types';
import type { Stop, Trip, TripData } from './types';

/** Why some saved data can't be opened. `isNewer` means the app is out of date. */
export class TripDataError extends Error {
  constructor(
    message: string,
    readonly isNewer = false,
  ) {
    super(message);
    this.name = 'TripDataError';
  }
}

/**
 * Turns saved text back into trips, checking everything on the way in. Backup
 * files and other programs can hold anything, so nothing is taken on trust.
 */
export function readTripData(text: string): TripData {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new TripDataError('This is not a trip file.');
  }

  const file = fields(raw, 'The file');
  if (typeof file.version !== 'number') throw new TripDataError('This is not a trip file.');
  if (file.version > FORMAT_VERSION) {
    throw new TripDataError('These trips were saved by a newer version of the app.', true);
  }
  // When version 2 exists, upgrade version 1 here before reading on.
  if (file.version !== FORMAT_VERSION) throw new TripDataError('Unknown trip format version.');

  const trips = list(file.trips, 'trips').map(readTrip);
  const stops = list(file.stops, 'stops').map(readStop);
  const tripIds = unique(trips, 'trips');
  unique(stops, 'stops');
  for (const stop of stops) {
    check(tripIds.has(stop.tripId), `"${stop.name}" belongs to a trip that isn't here.`);
  }
  return tidy({ version: FORMAT_VERSION, trips, stops });
}

/** Turns trips into text. It throws if that text couldn't be opened again. */
export function writeTripData(data: TripData): string {
  const text = JSON.stringify(data);
  readTripData(text);
  return text;
}

function readTrip(raw: unknown): Trip {
  const { id, name, startDate, endDate, ticketMomentPlayed } = fields(raw, 'A trip');
  check(isText(id), 'A trip has no ID.');
  check(isText(name), 'A trip has no name.');
  check(typeof ticketMomentPlayed === 'boolean', `"${name}" is missing ticketMomentPlayed.`);
  if (startDate === null && endDate === null) {
    return { id, name, startDate, endDate, ticketMomentPlayed };
  }
  check(isDate(startDate) && isDate(endDate), `"${name}" needs two real dates, or none.`);
  check(startDate <= endDate, `"${name}" ends before it starts.`);
  return { id, name, startDate, endDate, ticketMomentPlayed };
}

function readStop(raw: unknown): Stop {
  const { id, tripId, name, latitude, longitude, day, position } = fields(raw, 'A place');
  check(isText(id), 'A place has no ID.');
  check(isText(tripId), 'A place has no trip.');
  check(isText(name), 'A place has no name.');
  check(day === null || isCount(day, 1), `"${name}" has a day that isn't a number from 1.`);
  check(isCount(position, 0), `"${name}" has a position that isn't a number from 0.`);
  if (latitude === null && longitude === null) {
    return { id, tripId, name, latitude, longitude, day, position };
  }
  check(
    isWithin(latitude, 90) && isWithin(longitude, 180),
    `"${name}" needs a real latitude and longitude, or neither.`,
  );
  return { id, tripId, name, latitude, longitude, day, position };
}

function check(passes: boolean, message: string): asserts passes {
  if (!passes) throw new TripDataError(message);
}

const isText = (value: unknown): value is string =>
  typeof value === 'string' && value.trim() !== '';
const isCount = (value: unknown, from: number): value is number =>
  Number.isInteger(value) && (value as number) >= from;
const isWithin = (value: unknown, limit: number): value is number =>
  typeof value === 'number' && Math.abs(value) <= limit;

function fields(value: unknown, what: string): Record<string, unknown> {
  check(typeof value === 'object' && value !== null, `${what} is not in the trip format.`);
  return value as Record<string, unknown>;
}

function list(value: unknown, name: string): unknown[] {
  check(Array.isArray(value), `The list of ${name} is missing.`);
  return value;
}

function unique(items: { id: string }[], name: string): Set<string> {
  const ids = new Set(items.map(({ id }) => id));
  check(ids.size === items.length, `Two ${name} have the same ID.`);
  return ids;
}
