import { addStop, findStop, firstPinned, moveStop, pinStop, removeStop, renameStop, stopsOn } from './stops';
import { dayNote, setDayNote } from './days';
import { addTrip, deleteTrip, editTrip, mergeTrips } from './trips';
import {
  addCountry,
  finishQuestions,
  removeCountry,
  setDistances,
  setHome,
  setLastVisit,
} from './profile';
import { readTripData, writeTripData } from './readTripData';
import { NO_TRIPS } from './types';
import type { TripData } from './types';

/** Before every trip here. */
const ON = '2027-01-01';
const nowhere = { latitude: null, longitude: null };

/** Two days and Maybe, plus a second trip that nothing here should touch. */
function sample(): TripData {
  let data = addTrip(NO_TRIPS, {
    id: 'lisbon',
    name: 'Lisbon',
    startDate: '2027-05-12',
    endDate: '2027-05-13',
  }, ON);
  data = addTrip(data, { id: 'kyoto', name: 'Kyoto', startDate: null, endDate: null }, ON);
  const places: [string, string, number | null][] = [
    ['tower', 'lisbon', 1],
    ['castle', 'lisbon', 1],
    ['market', 'lisbon', 1],
    ['museum', 'lisbon', 2],
    ['garden', 'lisbon', 2],
    ['dinner', 'lisbon', null],
    ['temple', 'kyoto', null],
  ];
  for (const [id, tripId, day] of places) {
    data = addStop(data, { id, tripId, name: id, day, ...nowhere });
  }
  return data;
}

/** The plan as text, which also checks that positions run 0, 1, 2 with no gaps. */
function plan(data: TripData, tripId = 'lisbon') {
  return [1, 2, null].map((day) => {
    const stops = stopsOn(data, tripId, day);
    expect(stops.map(({ position }) => position)).toEqual(stops.map((_, index) => index));
    return stops.map(({ id }) => id).join(' ');
  });
}

test('new places go to the end of their day', () => {
  expect(plan(sample())).toEqual(['tower castle market', 'museum garden', 'dinner']);
});

test('a place can move up and down its day', () => {
  expect(plan(moveStop(sample(), 'market', 1, 0))[0]).toBe('market tower castle');
  expect(plan(moveStop(sample(), 'tower', 1, 1))[0]).toBe('castle tower market');
  expect(plan(moveStop(sample(), 'tower', 1, 2))[0]).toBe('castle market tower');
});

test('a place can move to another day or to Maybe, and both days close up', () => {
  expect(plan(moveStop(sample(), 'castle', 2, 1))).toEqual([
    'tower market',
    'museum castle garden',
    'dinner',
  ]);
  expect(plan(moveStop(sample(), 'tower', null, 0))).toEqual([
    'castle market',
    'museum garden',
    'tower dinner',
  ]);
});

test('a position past either end stops at the end', () => {
  expect(plan(moveStop(sample(), 'tower', 1, 99))[0]).toBe('castle market tower');
  expect(plan(moveStop(sample(), 'market', 1, -5))[0]).toBe('market tower castle');
});

test('removing a place closes the gap', () => {
  expect(plan(removeStop(sample(), 'castle'))[0]).toBe('tower market');
});

test('it knows a place is already in a trip, even renamed or measured a bit differently', () => {
  const spot = { latitude: 38.7139, longitude: -9.1335 };
  const castle = { id: 'pin', tripId: 'lisbon', name: 'Castle', day: 2, ...spot };
  const data = addStop(sample(), castle);
  const find = (changes: object, tripId = 'lisbon') =>
    findStop(data, tripId, { name: 'Castle', ...spot, ...changes })?.id;
  expect(find({})).toBe('pin');
  expect(find({ name: 'Another name' })).toBe('pin');
  expect(find({ latitude: 38.716 })).toBe('pin');
  expect(find({ latitude: 38.716, name: 'A café nearby' })).toBeUndefined();
  expect(find({ latitude: 41.15 })).toBeUndefined();
  expect(find({}, 'kyoto')).toBeUndefined();
});

test('a pin changes where a place is, and nothing else', () => {
  const dinner = { tripId: 'lisbon', name: 'Dinner with Ana', day: 1 };
  const data = addStop(sample(), { id: 'dinner', latitude: null, longitude: null, ...dinner });
  const before = data.stops.find(({ id }) => id === 'dinner');
  const spot = { latitude: 38.7203, longitude: -9.1357 };
  // A search result knows more than this, and none of it may end up in the trip.
  const pinned = pinStop(data, 'dinner', { ...spot, name: 'Ramiro', detail: 'Restaurant' } as never);
  expect(pinned.stops.find(({ id }) => id === 'dinner')).toEqual({ ...before, ...spot });
  expect(pinned.stops.filter(({ id }) => id !== 'dinner')).toEqual(
    data.stops.filter(({ id }) => id !== 'dinner'),
  );
  expect(pinStop(data, 'nobody', spot)).toBe(data);
});

test('renaming a place changes its name and nothing else', () => {
  const before = sample();
  const after = renameStop(before, 'castle', 'Castelo');
  expect(after.stops.find(({ id }) => id === 'castle')!.name).toBe('Castelo');
  const undone = renameStop(after, 'castle', before.stops.find(({ id }) => id === 'castle')!.name);
  expect(undone).toEqual(before);
});

test('a place that no longer exists changes nothing', () => {
  const data = sample();
  expect(moveStop(data, 'gone', 1, 0)).toBe(data);
  expect(removeStop(data, 'gone')).toBe(data);
  expect(renameStop(data, 'gone', 'Here')).toBe(data);
});

test('shortening a trip moves its leftover places to the end of Maybe', () => {
  const shorter = editTrip(sample(), 'lisbon', { endDate: '2027-05-12' }, ON);
  expect(plan(shorter)).toEqual(['tower castle market', '', 'dinner museum garden']);
});

test('removing the dates moves every place to Maybe, in the order they were planned', () => {
  const idea = editTrip(sample(), 'lisbon', { startDate: null, endDate: null }, ON);
  expect(plan(idea)).toEqual(['', '', 'dinner tower castle market museum garden']);
});

test('moving a trip to other dates or renaming it leaves the plan alone', () => {
  const later = { name: 'Lisbon again', startDate: '2027-06-01', endDate: '2027-06-02' };
  expect(plan(editTrip(sample(), 'lisbon', later, ON))).toEqual(plan(sample()));
});

test('a trip sits on the globe at its first place with a location', () => {
  const pin = (data: TripData, id: string) => ({
    ...data,
    stops: data.stops.map((stop) => (stop.id === id ? { ...stop, latitude: 1, longitude: 2 } : stop)),
  });
  expect(firstPinned(sample(), 'lisbon')).toBeUndefined();
  const inMaybe = pin(sample(), 'dinner');
  expect(firstPinned(inMaybe, 'lisbon')?.id).toBe('dinner');
  expect(firstPinned(pin(pin(inMaybe, 'garden'), 'castle'), 'lisbon')?.id).toBe('castle');
});

test('deleting a trip takes its places with it and leaves other trips alone', () => {
  const data = deleteTrip(sample(), 'lisbon');
  expect(data.trips.map(({ id }) => id)).toEqual(['kyoto']);
  expect(data.stops.map(({ id }) => id)).toEqual(['temple']);
});

test('a backup brings back its trips and leaves newer ones alone', () => {
  const backup = sample();
  let now = deleteTrip(removeStop(editTrip(backup, 'lisbon', { name: 'Oops' }, ON), 'castle'), 'kyoto');
  now = addTrip(now, { id: 'rome', name: 'Rome', startDate: null, endDate: null }, ON);
  const merged = mergeTrips(now, backup);
  expect(merged.trips.map(({ name }) => name)).toEqual(['Lisbon', 'Rome', 'Kyoto']);
  expect(plan(merged)).toEqual(plan(backup));
  expect(plan(merged, 'kyoto')).toEqual(plan(backup, 'kyoto'));
});

test('a backup fills in kilometres or miles, but never changes what you chose', () => {
  const [km, miles] = [setDistances(sample(), 'km'), setDistances(sample(), 'miles')];
  const after = (data: TripData, backup: TripData) => mergeTrips(data, backup).profile.distances;
  expect(after(sample(), miles)).toBe('miles');
  expect(after(km, miles)).toBe('km');
  expect(after(km, sample())).toBe('km');
  expect(miles.trips).toEqual(sample().trips);
});

test('a backup fills in your home, but never moves you', () => {
  const at = (name: string) => setHome(sample(), { name, latitude: 1, longitude: 2 });
  const after = (data: TripData, backup: TripData) => mergeTrips(data, backup).profile.home?.name;
  expect(after(sample(), at('Oslo'))).toBe('Oslo');
  expect(after(at('Porto'), at('Oslo'))).toBe('Porto');
  expect(after(at('Porto'), sample())).toBe('Porto');
});

test('nobody who has answered the questions gets them again after opening a backup', () => {
  const after = (data: TripData, backup: TripData) => mergeTrips(data, backup).profile.questionsAsked;
  expect(after(sample(), finishQuestions(sample()))).toBe(true);
  expect(after(finishQuestions(sample()), sample())).toBe(true);
  expect(after(sample(), sample())).toBe(false);
});

test('a backup adds its countries, but an old wish never comes back for one you’ve listed', () => {
  const lists = (visited: string, wishlist: string) => {
    const all = visited.split(' ').reduce((data, code) => addCountry(data, code, 'visited'), sample());
    return wishlist.split(' ').reduce((data, code) => addCountry(data, code, 'wishlist'), all);
  };
  const { countries } = mergeTrips(lists('CA PT', 'JP NO'), lists('JP IT', 'PT PE IT'));
  const on = (which: string) => countries.filter(({ list }) => list === which).map(({ code }) => code);
  expect(on('visited')).toEqual(['CA', 'PT', 'JP', 'IT']);
  expect(on('wishlist')).toEqual(['JP', 'NO', 'PE', 'IT']);
});

test('a backup fills in when you were last somewhere, but never changes what you said', () => {
  const at = (when: string | null) => setLastVisit(addCountry(sample(), 'PT', 'visited'), 'PT', when);
  const after = (data: TripData, backup: TripData) => mergeTrips(data, backup).countries[0].lastVisit;
  expect(after(at(null), at('2019-07'))).toBe('2019-07');
  expect(after(at('2024'), at('2019-07'))).toBe('2024');
});

test('a place that has moved to another trip’s ID is refused, not doubled', () => {
  const [first, ...rest] = sample().stops;
  const clash = { ...sample(), trips: [{ ...sample().trips[0], id: 'other' }], stops: [{ ...first, tripId: 'other' }] };
  expect(() => writeTripData(mergeTrips({ ...sample(), stops: [first, ...rest] }, clash))).toThrow(
    'same ID',
  );
});

test('no rule changes the data it was given, so undo can go back to it', () => {
  const data = sample();
  const before = JSON.stringify(data);
  moveStop(data, 'castle', 2, 0);
  removeStop(data, 'castle');
  editTrip(data, 'lisbon', { startDate: null, endDate: null }, ON);
  deleteTrip(data, 'lisbon');
  setLastVisit(addCountry(data, 'PT', 'visited'), 'PT', '2019');
  removeCountry(data, 'PT', 'visited');
  expect(JSON.stringify(data)).toBe(before);
});

test('hundreds of random changes never lose a place or leave a gap', () => {
  let seed = 7;
  const random = (below: number) => (seed = (seed * 48271) % 2147483647) % below;
  let data = sample();
  const everyone = data.stops.map(({ id }) => id).sort();
  for (let step = 0; step < 500; step++) {
    if (random(8) === 0) {
      const endDate = `2027-05-1${2 + random(2)}`;
      const dates = random(3) ? { startDate: '2027-05-12', endDate } : { startDate: null, endDate: null };
      data = editTrip(data, 'lisbon', dates, ON);
    } else {
      const { startDate, endDate } = data.trips[0];
      const days = !startDate ? [null] : endDate === '2027-05-12' ? [1, null] : [1, 2, null];
      data = moveStop(data, everyone[random(6)], days[random(days.length)], random(7) - 1);
    }
    plan(data);
    expect(data.stops.map(({ id }) => id).sort()).toEqual(everyone);
  }
});

test('a day has one note, which can be changed or cleared', () => {
  const beach = setDayNote(sample(), 'lisbon', 2, '  Beach day ');
  expect(dayNote(beach, 'lisbon', 2)).toBe('Beach day');
  expect(dayNote(beach, 'lisbon', 1)).toBe('');
  expect(dayNote(beach, 'lisbon', null)).toBe('');
  const museums = setDayNote(beach, 'lisbon', 2, 'Museums');
  expect(museums.days).toEqual([{ tripId: 'lisbon', day: 2, note: 'Museums' }]);
  expect(setDayNote(museums, 'lisbon', 2, ' ')).toEqual(sample());
});

test('a note waits while its day is gone, and is back when the trip has that day again', () => {
  const beach = setDayNote(sample(), 'lisbon', 2, 'Beach day');
  const shorter = editTrip(beach, 'lisbon', { endDate: '2027-05-12' }, ON);
  const saved = readTripData(writeTripData(shorter));
  const longer = editTrip(saved, 'lisbon', { endDate: '2027-05-13' }, ON);
  expect(dayNote(longer, 'lisbon', 2)).toBe('Beach day');
});

test('notes go with their trip when it is deleted, and come back with a backup', () => {
  const backup = setDayNote(sample(), 'lisbon', 1, 'Old town');
  const gone = deleteTrip(backup, 'lisbon');
  expect(gone.days).toEqual([]);
  expect(mergeTrips(gone, backup).days).toEqual(backup.days);
  const changed = setDayNote(backup, 'lisbon', 1, 'Oops');
  expect(mergeTrips(changed, backup).days).toEqual(backup.days);
});
