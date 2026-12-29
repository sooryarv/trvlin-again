import type { groupTrips, Trip, TripGroup } from '@/trips';

import { GROUP_NAMES } from './GroupMark';
import type { TicketMoment } from './useTicketMoment';

export type TripSection = {
  key: TripGroup | 'back';
  title: string;
  mark: TripGroup;
  trips: Trip[];
};

/**
 * The parts of the trip list, in order. A trip that just ended gets its own spot near the top,
 * where you'll see its ticket moment, but never above a trip that's on.
 */
export function tripSections(
  groups: ReturnType<typeof groupTrips>,
  ended: TicketMoment | null,
): TripSection[] {
  const sections = groups
    .map(({ group, trips }): TripSection => {
      const others = trips.filter(({ id }) => id !== ended?.trip.id);
      return { key: group, title: GROUP_NAMES[group], mark: group, trips: others };
    })
    .filter(({ trips }) => trips.length > 0);
  if (!ended) return sections;

  const isAway = sections[0]?.key === 'now';
  // Its mark is a target until it's stamped. On another trip already? Then only that one is "Now".
  const mark = isAway || ended.stage === 'done' ? 'past' : 'now';
  const back: TripSection = { key: 'back', title: 'Welcome back', mark, trips: [ended.trip] };
  sections.splice(isAway ? 1 : 0, 0, back);
  return sections;
}
