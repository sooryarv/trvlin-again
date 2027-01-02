import type { GlobePin, RestOn } from '@/globe';
import { firstPinned } from '@/trips';
import type { groupTrips, TripData } from '@/trips';

import type { TripSection } from './tripSections';

/** The pin of your home has no trip, so it gets a name of its own. */
export const HOME_PIN = 'home';

type Groups = ReturnType<typeof groupTrips>;

/** Your home, and every trip that has a place on the map. A trip's pin is at its first place. */
export function globePins(
  data: TripData,
  groups: Groups,
  /** The trip that just ended. Its pin turns into an X when it's stamped. */
  ended?: TripSection,
): GlobePin[] {
  const endedId = ended?.trips[0].id;
  const pins = groups.flatMap(({ group, trips }) =>
    trips.flatMap(({ id, name }): GlobePin[] => {
      const place = firstPinned(data, id);
      if (!place) return [];
      const { latitude, longitude } = place;
      return [
        { id, name, group: id === endedId && ended ? ended.mark : group, latitude, longitude },
      ];
    }),
  );
  const { home } = data.profile;
  if (!home) return pins;
  return [...pins, { ...home, id: HOME_PIN, name: `Home, ${home.name}`, group: 'home' }];
}

/**
 * What a globe with these pins rests on: the trip you're on, then one that just ended, then home.
 * Without a home it's the next trip, which is the first pin because the groups are in order.
 */
export function restOfGlobe(pins: GlobePin[], groups: Groups, ended?: TripSection): RestOn | null {
  const current = pins.find(({ group }) => group === 'now');
  const isAway = groups[0]?.group === 'now';
  const back = !isAway && pins.find(({ id }) => id === ended?.trips[0].id);
  const home = pins.find(({ id }) => id === HOME_PIN);
  return current || back || home || pins[0] || null;
}
