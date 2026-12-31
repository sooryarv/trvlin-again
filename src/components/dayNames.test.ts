import type { Stop, Trip } from '@/trips';

import { dayFacts, dayOnMap, factsText } from './dayNames';

const days = [1, 2, 3, null];
const withPins =
  (...pinned: (number | null)[]) =>
  (day: number | null) =>
    pinned.includes(day);

test('the map shows the day someone is reading', () => {
  expect(dayOnMap(days, 2, withPins(1, 2, null))).toBe(2);
  expect(dayOnMap(days, null, withPins(1, 2, null))).toBeNull();
});

test('a day without pins shows the last one before it, or else the first after', () => {
  expect(dayOnMap(days, 3, withPins(1, 2, null))).toBe(2);
  expect(dayOnMap(days, 1, withPins(3, null))).toBe(3);
  expect(dayOnMap(days, 1, withPins(null))).toBeNull();
});

test('there’s no map for a trip without pins', () => {
  expect(dayOnMap(days, 1, withPins())).toBeUndefined();
});

test('a day says its date, and how long its trail is once it has one', () => {
  const trip: Trip = {
    id: 't',
    name: 'Lisbon',
    startDate: '2027-05-12',
    endDate: '2027-05-13',
    ticketMomentPlayed: false,
  };
  const stop = (id: string, latitude: number, longitude: number): Stop => ({
    id,
    tripId: 't',
    name: id,
    latitude,
    longitude,
    day: 1,
    position: 0,
  });
  const [tower, factory] = [stop('tower', 38.6916, -9.216), stop('factory', 38.7035, -9.1789)];
  const say = (day: number | null, stops: Stop[]) => factsText(dayFacts(trip, day, stops, 'km'));

  expect(say(1, [tower, factory])).toBe('Wed 12 May · 3.5 km in a straight line');
  expect(say(1, [tower])).toBe('Wed 12 May');
  expect(say(null, [tower, factory])).toBe('Not on a day yet');
  expect(factsText(dayFacts(trip, 1, [tower, factory], 'miles'))).toBe(
    'Wed 12 May · 2.2 miles in a straight line',
  );
});
