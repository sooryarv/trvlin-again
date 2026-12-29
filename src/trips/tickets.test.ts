import { tearTickets, ticketToTear } from './tickets';
import { addTrip, editTrip } from './trips';
import { NO_TRIPS } from './types';
import type { TripData } from './types';

/** Adds a trip that was planned before any of these dates. */
const plan = (data: TripData, id: string, startDate: string | null, endDate = startDate) =>
  addTrip(data, { id, name: id, startDate, endDate }, '2026-01-01');

const data = [
  ['rome', '2027-03-01', '2027-03-04'],
  ['oslo', '2027-03-20', '2027-03-22'],
  ['someday', null],
].reduce<TripData>((sum, [id, start, end]) => plan(sum, id!, start!, end ?? start!), NO_TRIPS);

const due = (trips: TripData, on: string) => ticketToTear(trips.trips, on)?.id ?? null;

test('a pass keeps its stub until the day after the trip', () => {
  expect(due(data, '2027-03-04')).toBe(null);
  expect(due(data, '2027-03-05')).toBe('rome');
});

test('it only tears once', () => {
  const after = tearTickets(data, '2027-03-05');
  expect(due(after, '2027-03-05')).toBe(null);
  expect(due(after, '2027-03-23')).toBe('oslo');
});

test('if several trips ended, only the latest gets its moment', () => {
  expect(due(data, '2027-06-01')).toBe('oslo');
  expect(due(tearTickets(data, '2027-06-01'), '2027-06-01')).toBe(null);
});

test('nothing changes when there is nothing to tear', () => {
  expect(tearTickets(data, '2027-03-04')).toBe(data);
});

test('a trip that was over before you added it has no stub to tear', () => {
  const old = { id: 'paris', name: 'Paris', startDate: '2019-05-01', endDate: '2019-05-04' };
  expect(due(addTrip(NO_TRIPS, old, '2027-01-01'), '2027-01-01')).toBe(null);
});

test('a trip that moves into the future gets its stub back, and a renamed one doesn’t', () => {
  const on = '2027-03-23';
  const torn = tearTickets(data, on);
  expect(due(editTrip(torn, 'oslo', { name: 'Oslo again' }, on), on)).toBe(null);
  const later = { startDate: '2027-04-20', endDate: '2027-04-22' };
  expect(due(editTrip(torn, 'oslo', later, on), '2027-04-23')).toBe('oslo');
});
