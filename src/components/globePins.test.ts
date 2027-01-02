import { groupTrips, sampleTrips } from '@/trips';

import { globePins, HOME_PIN, restOfGlobe } from './globePins';
import { tripSections } from './tripSections';

const TODAY = '2027-01-02';
const data = sampleTrips(TODAY);
const groups = groupTrips(data.trips, TODAY);
const home = { name: 'Toronto', latitude: 43.7, longitude: -79.4 };
const withHome = { ...data, profile: { ...data.profile, home } };

test('every trip with a place on the map has a pin, and so does your home', () => {
  const pins = globePins(data, groups);
  expect(pins.map(({ group }) => group)).toEqual(
    groups.flatMap(({ group, trips }) => trips.map(() => group)),
  );
  expect(globePins({ ...data, stops: [] }, groups)).toEqual([]);

  expect(globePins(withHome, groups)).toEqual([
    ...pins,
    { ...home, id: HOME_PIN, name: 'Home, Toronto', group: 'home' },
  ]);
});

test('the globe rests on the trip you’re on, then on one that just ended, then on home', () => {
  const restOn = (now: typeof groups, trip = null as (typeof data.trips)[number] | null) => {
    const ended = tripSections(now, trip && { trip, stage: 'whole', tear: () => {} }).find(
      ({ key }) => key === 'back',
    );
    return restOfGlobe(globePins(withHome, now, ended), now, ended);
  };
  const atHome = groups.filter(({ group }) => group !== 'now');
  const past = groups.find(({ group }) => group === 'past')!.trips[0];

  expect(restOn(groups, past)).toMatchObject({ id: groups[0].trips[0].id });
  expect(restOn(atHome, past)).toMatchObject({ id: past.id });
  expect(restOn(atHome)).toMatchObject({ id: HOME_PIN });
});

test('without a home it rests on the next trip, and without trips on nothing', () => {
  const atHome = groups.filter(({ group }) => group !== 'now');
  expect(restOfGlobe(globePins(data, atHome), atHome)).toMatchObject({ group: 'upcoming' });
  expect(restOfGlobe([], [])).toBeNull();
});
