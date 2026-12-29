import type { TripData } from './types';

/** The longest note you can type for a day. Enough for a label, too short for a diary. */
export const DAY_NOTE_LENGTH = 30;

/** What someone wrote beside a day's title, like "Beach day". Empty if there's nothing. */
export function dayNote(data: TripData, tripId: string, day: number | null): string {
  return data.days.find((row) => row.tripId === tripId && row.day === day)?.note ?? '';
}

/** Writes a day's note, replaces it, or removes it when it's empty. */
export function setDayNote(data: TripData, tripId: string, day: number, note: string): TripData {
  const others = data.days.filter((row) => row.tripId !== tripId || row.day !== day);
  const text = note.trim();
  return { ...data, days: text ? [...others, { tripId, day, note: text }] : others };
}
