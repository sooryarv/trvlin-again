import { groupTrips } from '@/trips';
import type { Trip } from '@/trips';

import { tripSections } from './tripSections';

const TODAY = '2027-03-10';
const trip = (id: string, startDate: string | null, endDate = startDate): Trip => ({
  id,
  name: id,
  startDate,
  endDate,
  ticketMomentPlayed: false,
});
const rome = trip('rome', '2027-03-01', '2027-03-08');
const oslo = trip('oslo', '2027-03-09', '2027-03-12');
const old = trip('old', '2025-01-01');
const next = trip('next', '2027-08-01');

const list = (trips: Trip[], stage: 'whole' | 'done' | null) =>
  tripSections(groupTrips(trips, TODAY), stage && { trip: rome, stage, tear: () => {} }).map(
    ({ title, mark, trips: shown }) => `${title} (${mark}): ${shown.map(({ id }) => id).join()}`,
  );

test('a trip that just ended comes first, and isn’t in Past as well', () => {
  const trips = [old, next, rome];
  expect(list(trips, 'whole')).toEqual([
    'Welcome back (now): rome',
    'Upcoming (upcoming): next',
    'Past (past): old',
  ]);
  expect(list(trips, 'done')[0]).toBe('Welcome back (past): rome');
  expect(list(trips, null).at(-1)).toBe('Past (past): rome,old');
});

test('a trip that’s on stays first, and is the only one marked as Now', () => {
  expect(list([rome, oslo], 'whole')).toEqual(['Now (now): oslo', 'Welcome back (past): rome']);
});
