import {
  dateOfDay,
  dayCount,
  daysBetween,
  groupOf,
  groupTrips,
  isDate,
  isMonth,
  today,
  withStart,
} from './dates';
import type { Trip } from './types';

const lisbon = { startDate: '2027-05-12', endDate: '2027-05-15' };
const idea = { startDate: null, endDate: null };

test('only real dates written as YYYY-MM-DD count', () => {
  expect(isDate('2028-02-29')).toBe(true);
  for (const wrong of ['2027-02-29', '2027-02-30', '2027-13-01', '2027-5-1', '12 May', '', null]) {
    expect(isDate(wrong)).toBe(false);
  }
});

test('a month needs its year, and a year is enough by itself', () => {
  expect(['2019-07', '2019'].every(isMonth)).toBe(true);
  expect(['2019-13', '2019-7', '07', '2019-07-01', '', null].some(isMonth)).toBe(false);
});

test('today is the date on the reader’s own clock, even just before and after midnight', () => {
  expect(today(new Date(2027, 0, 5, 0, 1))).toBe('2027-01-05');
  expect(today(new Date(2027, 11, 31, 23, 59))).toBe('2027-12-31');
});

test('a trip counts both its first and last day', () => {
  expect(dayCount(lisbon)).toBe(4);
  expect(dayCount({ startDate: '2027-05-12', endDate: '2027-05-12' })).toBe(1);
  expect(dayCount(idea)).toBe(0);
});

test('counting days works across clock changes, leap days and new year', () => {
  expect(daysBetween('2027-03-27', '2027-03-29')).toBe(2);
  expect(daysBetween('2028-02-28', '2028-03-01')).toBe(2);
  expect(dateOfDay({ startDate: '2027-12-30', endDate: '2028-01-02' }, 4)).toBe('2028-01-02');
  expect(dateOfDay(idea, 1)).toBeNull();
});

test('the group comes from the dates, and the first and last day are both Now', () => {
  expect(groupOf(lisbon, '2027-05-11')).toBe('upcoming');
  expect(groupOf(lisbon, '2027-05-12')).toBe('now');
  expect(groupOf(lisbon, '2027-05-15')).toBe('now');
  expect(groupOf(lisbon, '2027-05-16')).toBe('past');
  expect(groupOf(idea, '2027-05-12')).toBe('possible');
});

test('a new start date keeps the length of the trip', () => {
  expect(withStart(lisbon, '2027-05-30')).toEqual({
    startDate: '2027-05-30',
    endDate: '2027-06-02',
  });
  expect(withStart(idea, '2027-05-30')).toEqual({
    startDate: '2027-05-30',
    endDate: '2027-05-30',
  });
  expect(withStart(lisbon, null)).toEqual(idea);
});

test('trips are grouped and sorted, and empty groups are left out', () => {
  const trip = (id: string, startDate: string | null, endDate = startDate): Trip => ({
    id,
    name: id,
    startDate,
    endDate,
    ticketMomentPlayed: false,
  });
  const trips = [
    trip('later', '2027-09-01'),
    trip('older', '2024-01-01'),
    trip('b-idea', null),
    trip('soon', '2027-06-01'),
    trip('recent', '2026-01-01'),
    trip('a-idea', null),
  ];
  const shown = groupTrips(trips, '2027-05-12').map(({ group, trips: members }) => [
    group,
    members.map(({ id }) => id).join(' '),
  ]);
  expect(shown).toEqual([
    ['upcoming', 'soon later'],
    ['possible', 'b-idea a-idea'],
    ['past', 'recent older'],
  ]);
});
