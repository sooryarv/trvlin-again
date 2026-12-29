import { addTrip, deleteTrip } from '@/trips';
import type { TripData } from '@/trips';

import { createTripStore } from './tripStore';

/** Storage that lives in a variable and can be told to misbehave. */
function pretendDevice(text: string | null = null) {
  const device = {
    text,
    full: false,
    blocked: false,
    writes: 0,
    tellTabs: [] as (() => void)[],
    read: async () => {
      if (device.blocked) throw new Error('blocked');
      return device.text;
    },
    write: async (next: string) => {
      if (device.full) throw new Error('full');
      device.text = next;
      device.writes += 1;
    },
    onOutsideChange: (listener: () => void) => void device.tellTabs.push(listener),
  };
  return device;
}

const add = (id: string) => (data: TripData) =>
  addTrip(data, { id, name: id, startDate: null, endDate: null }, '2027-01-01');
const remove = (id: string) => (data: TripData) => deleteTrip(data, id);
const names = (data: TripData) => data.trips.map(({ name }) => name).join(' ');
const settle = () => new Promise((resolve) => setTimeout(resolve, 5));

async function open(device: ReturnType<typeof pretendDevice>) {
  const store = createTripStore(device);
  await settle();
  return { ...store, shown: () => names(store.getState().data) };
}

test('trips are still there after closing and opening again', async () => {
  const device = pretendDevice();
  await (await open(device)).change(add('Lisbon'));
  expect((await open(device)).shown()).toBe('Lisbon');
});

test('it waits for the saved trips before saying it is ready', async () => {
  const store = createTripStore(pretendDevice());
  expect(store.getState().status).toBe('loading');
  await settle();
  expect(store.getState().status).toBe('ready');
});

test('changes made at the same moment are all kept', async () => {
  const store = await open(pretendDevice());
  await Promise.all([store.change(add('A')), store.change(add('B')), store.change(add('C'))]);
  expect(store.shown()).toBe('A B C');
});

test('two open tabs keep each other’s changes, even if one missed the news', async () => {
  const device = pretendDevice();
  const [one, two] = [await open(device), await open(device)];
  await one.change(add('A'));
  await two.change(add('B'));
  expect(two.shown()).toBe('A B');
  device.tellTabs.forEach((tell) => tell());
  await settle();
  expect(one.shown()).toBe('A B');
});

test.each([
  ['broken', 'not a trip file'],
  ['newer', '{"version":99}'],
])('trips it cannot open are left alone (%s)', async (status, text) => {
  const device = pretendDevice(text);
  const store = await open(device);
  expect(store.getState().status).toBe(status);
  await store.change(add('Lisbon'));
  expect(device.text).toBe(text);
});

test('when the browser blocks storage, it says so', async () => {
  const device = pretendDevice();
  device.blocked = true;
  expect((await open(device)).getState().status).toBe('blocked');
});

test('when the device is full, changes stay on screen and are saved once there is room', async () => {
  const device = pretendDevice();
  const store = await open(device);
  device.full = true;
  await store.change(add('A'));
  expect([store.shown(), store.getState().saveFailed]).toEqual(['A', true]);
  device.full = false;
  await store.change(add('B'));
  expect([store.shown(), store.getState().saveFailed]).toEqual(['A B', false]);
  expect(names(JSON.parse(device.text!))).toBe('A B');
});

test('undo brings back what was deleted, and saves it', async () => {
  const device = pretendDevice();
  const store = await open(device);
  await store.change(add('Lisbon'));
  await store.change(remove('Lisbon'), 'Lisbon deleted');
  expect([store.shown(), store.getState().undoMessage]).toEqual(['', 'Lisbon deleted']);
  await store.undo();
  expect([store.shown(), store.getState().undoMessage]).toEqual(['Lisbon', null]);
  expect(names(JSON.parse(device.text!))).toBe('Lisbon');
});

test('undo is only offered until the next change, so it can never take back two things', async () => {
  const store = await open(pretendDevice());
  await store.change(add('A'));
  await store.change(remove('A'), 'A deleted');
  await store.change(add('B'));
  await store.undo();
  expect(store.shown()).toBe('B');
});

test('undo does not wipe out a change from another tab', async () => {
  const device = pretendDevice();
  const [one, two] = [await open(device), await open(device)];
  await one.change(add('A'));
  await one.change(remove('A'), 'A deleted');
  await two.change(add('B'));
  await one.undo();
  expect(one.shown()).toBe('B');
});

test('a change that breaks the format is refused, and later changes still work', async () => {
  const store = await open(pretendDevice());
  await expect(store.change(add(' '))).rejects.toThrow('no ID');
  await store.change(add('A'));
  expect(store.shown()).toBe('A');
});

test('a change that does nothing is not saved', async () => {
  const device = pretendDevice();
  await (await open(device)).change((data) => data);
  expect(device.writes).toBe(0);
});

test('a quiet change leaves undo alone, and undo keeps the quiet change', async () => {
  const store = await open(pretendDevice());
  const mark: Parameters<typeof store.change>[0] = (data) => ({
    ...data,
    trips: data.trips.map((trip) => ({ ...trip, ticketMomentPlayed: true })),
  });
  await store.change(add('Lisbon'));
  await store.change(add('Porto'));
  await store.change(remove('Lisbon'), 'Lisbon deleted');
  await store.changeQuietly(mark);
  expect(store.getState().undoMessage).toBe('Lisbon deleted');
  await store.undo();
  expect(store.shown()).toBe('Lisbon Porto');
  expect(store.getState().data.trips.every((trip) => trip.ticketMomentPlayed)).toBe(true);
});
