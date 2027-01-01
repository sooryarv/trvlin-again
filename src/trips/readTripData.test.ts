import example from './example.json';
import { newId } from './newId';
import { readTripData, TripDataError, writeTripData } from './readTripData';
import { stopsOn } from './stops';
import { NO_PROFILE, NO_TRIPS } from './types';

/** The example from the docs with one thing changed. */
function changed(change: (file: any) => void): string {
  const file = JSON.parse(JSON.stringify(example));
  change(file);
  return JSON.stringify(file);
}

test('the example in the docs opens, and saving it changes nothing', () => {
  const data = readTripData(JSON.stringify(example));
  expect(data.trips.map(({ name }) => name)).toEqual(['Lisbon', 'Patagonia']);
  expect(JSON.parse(writeTripData(data))).toEqual(example);
});

test.each<[string, object]>([
  ['days had notes', { version: 1, days: undefined }],
  ['there were settings', { version: 2 }],
])('trips saved before %s still open, with everything they had', (_, older) => {
  const { days, ...file } = { ...example, profile: undefined, countries: undefined, ...older };
  const data = readTripData(JSON.stringify({ ...file, days }));
  const now = readTripData(JSON.stringify(example));
  // They already have trips, so nobody asks them the questions for newcomers.
  const profile = { ...NO_PROFILE, questionsAsked: true };
  const { trips, stops } = now;
  expect(data).toEqual({ ...NO_TRIPS, profile, trips, stops, days: days ?? [] });
  expect(JSON.parse(writeTripData(data)).version).toBe(4);
});

test('what was saved before there were questions keeps its settings', () => {
  const { questionsAsked: _, ...profile } = example.profile;
  const older = changed((file) => Object.assign(file, { version: 3, profile }));
  expect(readTripData(older)).toEqual(readTripData(JSON.stringify(example)));
  const empty = readTripData(JSON.stringify({ ...NO_TRIPS, version: 3 }));
  expect(empty).toEqual(NO_TRIPS);
});

test('what you haven’t said about yourself is empty, and no reason to refuse the file', () => {
  const data = readTripData(
    changed((file) => {
      file.profile = { distances: 'miles' };
      delete file.countries;
    }),
  );
  expect(data.profile).toEqual({ ...NO_PROFILE, distances: 'miles' });
  expect(data.countries).toEqual([]);
});

test('having no trips is fine', () => {
  expect(readTripData(writeTripData(NO_TRIPS))).toEqual(NO_TRIPS);
});

test.each<[string, (file: any) => void]>([
  ['a trip without a name', (file) => (file.trips[0].name = ' ')],
  ['only one date', (file) => (file.trips[0].endDate = null)],
  ['a missing date field', (file) => delete file.trips[1].startDate],
  ['a date that does not exist', (file) => (file.trips[0].endDate = '2027-05-32')],
  ['a trip that ends before it starts', (file) => (file.trips[0].endDate = '2027-05-01')],
  ['two trips with the same ID', (file) => (file.trips[1].id = file.trips[0].id)],
  ['a place from a missing trip', (file) => (file.stops[0].tripId = 'gone')],
  ['only a latitude', (file) => (file.stops[0].longitude = null)],
  ['a latitude off the globe', (file) => (file.stops[0].latitude = 91)],
  ['a location written as text', (file) => (file.stops[0].latitude = '38.7')],
  ['day 0', (file) => (file.stops[0].day = 0)],
  ['half a position', (file) => (file.stops[0].position = 0.5)],
  ['no list of places', (file) => delete file.stops],
  ['no list of days', (file) => delete file.days],
  ['a note that is empty', (file) => (file.days[0].note = ' ')],
  ['a note for day 0', (file) => (file.days[0].day = 0)],
  ['a note for a missing trip', (file) => (file.days[0].tripId = 'gone')],
  ['two notes for one day', (file) => file.days.push(file.days[0])],
  ['distances in something else', (file) => (file.profile.distances = 'steps')],
  ['questions that were asked twice', (file) => (file.profile.questionsAsked = 2)],
  ['a home without a name', (file) => (file.profile.home.name = '')],
  ['a home that is nowhere', (file) => (file.profile.home.latitude = null)],
  ['a country by its name', (file) => (file.countries[0].code = 'Canada')],
  ['a country on no list', (file) => delete file.countries[0].list],
  ['a country twice on one list', (file) => file.countries.push(file.countries[0])],
  ['a last visit that isn’t a month', (file) => (file.countries[0].lastVisit = 'July')],
  ['a last visit to a wish', (file) => (file.countries.at(-1).lastVisit = '2019')],
  ['a trip that is just text', (file) => (file.trips[0] = 'Lisbon')],
])('refuses %s', (_, change) => {
  expect(() => readTripData(changed(change))).toThrow(TripDataError);
});

test.each(['', 'hello', 'null', '[]', '{}'])('refuses a file that holds %p', (text) => {
  expect(() => readTripData(text)).toThrow(TripDataError);
});

test('says when the file is from a newer app, which is not the same as broken', () => {
  const isNewer = (version: number) => {
    try {
      readTripData(changed((file) => (file.version = version)));
    } catch (error) {
      return (error as TripDataError).isNewer;
    }
  };
  expect(isNewer(5)).toBe(true);
  expect(isNewer(0)).toBe(false);
  expect(isNewer(1.5)).toBe(false);
});

test('a place on a day the trip does not have goes to Maybe, and gaps close', () => {
  const data = readTripData(
    changed((file) => {
      file.stops[0].day = 9;
      file.stops[1].position = 5;
    }),
  );
  const maybe = stopsOn(data, data.trips[0].id, null);
  expect(maybe.map(({ name, position }) => [name, position])).toEqual([
    ['Dinner with Ana', 0],
    ['Belém Tower', 1],
  ]);
});

test('refuses to write trips that could not be opened again', () => {
  const data = readTripData(JSON.stringify(example));
  const trips = [{ ...data.trips[0], endDate: '2027-01-01' }, data.trips[1]];
  expect(() => writeTripData({ ...data, trips })).toThrow('ends before it starts');
});

test('IDs are long and never repeat', () => {
  const ids = Array.from({ length: 1000 }, newId);
  expect(new Set(ids).size).toBe(1000);
  expect(ids[0]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});
