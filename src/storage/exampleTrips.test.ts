import { addCountry, addTrip, deleteTrip, NO_TRIPS, setDistances, setHome } from '@/trips';
import type { TripData } from '@/trips';

import { withExample } from './exampleTrips';
import { createTripStore } from './tripStore';

const add = (name: string) => (data: TripData) =>
  addTrip(data, { id: name, name, startDate: null, endDate: null }, '2027-01-01');
const names = (data: TripData) => data.trips.map(({ name }) => name).join(' ');

/** A phone that already has a trip to Rome on it. */
async function open() {
  const device = { text: null as string | null };
  const store = withExample(
    createTripStore({
      read: async () => device.text,
      write: async (text) => {
        device.text = text;
      },
    }),
  );
  await store.change(add('Rome'));
  return { device, store, shown: () => names(store.getState().data) };
}

test('nothing you do in the example reaches your own trips', async () => {
  const { device, store, shown } = await open();
  const before = device.text;
  await store.openExample(add('Lisbon')(NO_TRIPS));
  expect([shown(), store.isExample(), store.hasOwnTrips()]).toEqual(['Lisbon', true, true]);

  await store.change(add('Porto'), 'Porto added');
  await store.changeQuietly(add('Kyoto'));
  await store.change((data) => deleteTrip(data, 'Lisbon'));
  expect(shown()).toBe('Porto Kyoto');
  expect(device.text).toBe(before);

  store.closeExample();
  expect([shown(), store.isExample()]).toEqual(['Rome', false]);
});

test('Undo in the example only undoes the example', async () => {
  const { store, shown } = await open();
  await store.openExample(add('Lisbon')(NO_TRIPS));
  await store.change(add('Porto'), 'Porto added');
  await store.undo();
  expect(shown()).toBe('Lisbon');
  store.closeExample();
  expect(shown()).toBe('Rome');
});

test('the example is ready the moment the app sees it', async () => {
  const { store } = await open();
  const seen: string[] = [];
  store.subscribe(() => seen.push(`${store.getState().status} ${names(store.getState().data)}`));
  await store.openExample(add('Lisbon')(NO_TRIPS));
  expect(seen).toEqual(['ready Lisbon']);
});

test('the example shows distances the way you chose, and not where you live or have been', async () => {
  const { store } = await open();
  await store.change((data) => setDistances(data, 'miles'));
  await store.change((data) => setHome(data, { name: 'Porto', latitude: 41.1, longitude: -8.6 }));
  await store.change((data) => addCountry(data, 'PT', 'visited'));
  await store.openExample(add('Lisbon')(NO_TRIPS));
  const { profile, countries } = store.getState().data;
  expect([profile, countries]).toEqual([{ ...NO_TRIPS.profile, distances: 'miles' }, []]);
  store.closeExample();
  expect(store.getState().data.profile.home?.name).toBe('Porto');
});
