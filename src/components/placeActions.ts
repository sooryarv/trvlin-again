import { changeTrips } from '@/storage';
import { moveStop, pinStop, removeStop, renameStop } from '@/trips';
import type { Stop } from '@/trips';

import type { Action } from './ActionSheet';
import { dayName } from './dayNames';
import type { Day } from './dayNames';

// Each of these shows a message that offers to undo it.

export function movePlace({ id }: Stop, day: Day, position: number, message: string) {
  void changeTrips((latest) => moveStop(latest, id, day, position), message);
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

/** Every other day a place could go to, and Maybe. */
export function otherDays(stop: Stop, days: Day[], label: (day: Day) => string): Action[] {
  return days
    .filter((day) => day !== stop.day)
    .map((day) => ({
      label: label(day),
      onPress: () => movePlace(stop, day, Infinity, `${stop.name} moved to ${dayName(day)}`),
    }));
}
