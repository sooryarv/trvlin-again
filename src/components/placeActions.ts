import { changeTrips } from '@/storage';
import { moveStop, pinStop, removeStop, renameStop, setDayNote } from '@/trips';
import type { Stop } from '@/trips';

import type { Action } from './ActionSheet';
import { dayName } from './dayNames';
import type { Day } from './dayNames';

// Each of these shows a message that offers to undo it.

function movePlace({ id }: Stop, day: Day, position: number, message: string) {
  void changeTrips((latest) => moveStop(latest, id, day, position), message);
}

/** After dragging. Says which way it went, or which day. */
export function dropPlace(stop: Stop, day: Day, position: number) {
  const way = position < stop.position ? 'up' : 'down';
  const where = day === stop.day ? way : `to ${dayName(day)}`;
  movePlace(stop, day, position, `${stop.name} moved ${where}`);
}

export function removePlace({ id, name }: Stop) {
  void changeTrips((latest) => removeStop(latest, id), `${name} removed`);
}

export function renamePlace({ id }: Stop, name: string) {
  void changeTrips((latest) => renameStop(latest, id, name), `Renamed to ${name}`);
}

export function pinPlace({ id, name }: Stop, where: { latitude: number; longitude: number }) {
  void changeTrips((latest) => pinStop(latest, id, where), `${name} now has a pin`);
}

/** An empty note removes the one that was there. */
export function writeNote(tripId: string, day: number, note: string) {
  const what = note.trim() ? 'saved' : 'removed';
  void changeTrips(
    (latest) => setDayNote(latest, tripId, day, note),
    `${dayName(day)} note ${what}`,
  );
}

/** One step up or down in its own day. The buttons that do the same as dragging. */
export function upAndDown(stop: Stop, howMany: number): Action[] {
  const step = (label: string, by: number) => ({
    label,
    onPress: () => dropPlace(stop, stop.day, stop.position + by),
  });
  return [
    ...(stop.position > 0 ? [step('Move up', -1)] : []),
    ...(stop.position < howMany - 1 ? [step('Move down', 1)] : []),
  ];
}

/** Every other day a place could go to, and Maybe. */
export function otherDays(stop: Stop, days: Day[], label: (day: Day) => string): Action[] {
  return days
    .filter((day) => day !== stop.day)
    .map((day) => ({
      label: label(day),
      onPress: () => movePlace(stop, day, Infinity, `${stop.name} moved to ${dayName(day)}`),
    }));
}
