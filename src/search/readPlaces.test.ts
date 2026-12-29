import { readPlaces } from './readPlaces';

/** The shape is from Photon's own documentation. */
const feature = (properties: object, coordinates: unknown = [-9.2159, 38.6916]) => ({
  type: 'Feature',
  properties: { osm_type: 'W', osm_id: 1, osm_key: 'tourism', osm_value: 'attraction', ...properties },
  geometry: { type: 'Point', coordinates },
});
const read = (...features: unknown[]) => readPlaces({ type: 'FeatureCollection', features });
const lisbon = { city: 'Lisbon', state: 'Lisbon', country: 'Portugal' };

test('a place has a name, what and where it is, and its location the right way round', () => {
  expect(read(feature({ name: 'Belém Tower', ...lisbon }))).toEqual([
    {
      id: 'W1',
      name: 'Belém Tower',
      detail: 'Attraction · Lisbon, Portugal',
      latitude: 38.6916,
      longitude: -9.2159,
    },
  ]);
});

test('labels become words, and vague ones are left out', () => {
  const detail = (properties: object) => read(feature({ name: 'Belém', ...properties }))[0].detail;
  expect(detail({ osm_value: 'tram_stop', ...lisbon })).toBe('Tram stop · Lisbon, Portugal');
  expect(detail({ osm_value: 'administrative', type: 'district', ...lisbon })).toBe(
    'District · Lisbon, Portugal',
  );
  expect(detail({ osm_value: 'yes', type: 'house', ...lisbon })).toBe('Lisbon, Portugal');
  expect(detail({ osm_value: 'city', state: 'Pará', country: 'Brazil' })).toBe('City · Pará, Brazil');
});

test('a city doesn’t repeat its own name, and an address uses its street', () => {
  expect(read(feature({ name: 'Lisbon', osm_value: 'city', ...lisbon }))[0].detail).toBe(
    'City · Portugal',
  );
  const address = { street: 'Rua Augusta', housenumber: '12', osm_value: 'yes', type: 'house' };
  expect(read(feature({ ...address, ...lisbon }))[0].name).toBe('Rua Augusta 12');
});

test('the same place twice is shown once', () => {
  const tower = { name: 'Belém Tower', ...lisbon };
  expect(read(feature(tower), feature({ ...tower, osm_id: 2 }), feature(tower))).toHaveLength(1);
  expect(read(feature(tower), feature({ ...tower, osm_id: 2, city: 'Porto' }))).toHaveLength(2);
});

test('results we can’t use are left out', () => {
  expect(
    read(
      null,
      {},
      feature({}),
      feature({ name: '  ' }),
      feature({ name: 'Nowhere' }, null),
      feature({ name: 'Off the map' }, [0, 91]),
      feature({ name: 'Text' }, ['1', '2']),
    ),
  ).toEqual([]);
});

test('an answer that isn’t a list of places is an error, not "nothing found"', () => {
  for (const answer of [null, 'busy', {}, { features: 'none' }]) {
    expect(() => readPlaces(answer)).toThrow();
  }
});
