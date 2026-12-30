import { count, dateRange, dayMonth, monthYear, weekday } from './dateRange';

test('a date range never repeats a month or year', () => {
  expect(dateRange('2027-05-12', '2027-05-12')).toBe('12 May 2027');
  expect(dateRange('2027-05-12', '2027-05-15')).toBe('12–15 May 2027');
  expect(dateRange('2027-05-30', '2027-06-02')).toBe('30 May – 2 June 2027');
  expect(dateRange('2027-12-30', '2028-01-02')).toBe('30 Dec 2027 – 2 Jan 2028');
});

test('weekdays are right wherever you are', () => {
  expect(weekday('2027-05-12')).toBe('Wed 12 May');
  expect(weekday('2028-02-29')).toBe('Tue 29 Feb');
  expect(dayMonth('2028-02-29')).toBe('29 Feb');
});

test('a month can also be only a year', () => {
  expect([monthYear('2019-07'), monthYear('2019')]).toEqual(['July 2019', '2019']);
});

test('only one of something has no s', () => {
  expect([count(0, 'place'), count(1, 'place'), count(2, 'day')]).toEqual([
    '0 places',
    '1 place',
    '2 days',
  ]);
});
