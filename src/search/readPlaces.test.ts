import { readPlaces } from './readPlaces';

/** The shape is from Nominatim's own documentation. */
const feature = (properties: object, coordinates: unknown = [-9.2159, 38.6916]) => ({
  type: 'Feature',
  properties: { osm_type: 'way', osm_id: 1, category: 'tourism', type: 'attraction', ...properties },
  geometry: { type: 'Point', coordinates },
});
const read = (...features: unknown[]) => readPlaces({ type: 'FeatureCollection', features });
const lisbon = { address: { city: 'Lisbon', state: 'Lisbon', country: 'Portugal' } };

test('a place has a name, what and where it is, and its location the right way round', () => {
  expect(read(feature({ name: 'Belém Tower', ...lisbon }))).toEqual([
    {
      id: 'way1',
      name: 'Belém Tower',
      detail: 'Attraction · Lisbon, Portugal',
      latitude: 38.6916,
      longitude: -9.2159,
    },
  ]);
});

test('labels become words, and vague ones are left out', () => {
  const detail = (properties: object) => read(feature({ name: 'Belém', ...properties }))[0].detail;
  expect(detail({ type: 'tram_stop', ...lisbon })).toBe('Tram stop · Lisbon, Portugal');
  expect(detail({ type: 'administrative', addresstype: 'suburb', ...lisbon })).toBe(
    'Suburb · Lisbon, Portugal',
  );
  expect(detail({ type: 'yes', addresstype: 'shop', ...lisbon })).toBe('Shop · Lisbon, Portugal');
  expect(detail({ type: 'house', addresstype: 'place', ...lisbon })).toBe('Lisbon, Portugal');
  const road = { category: 'highway', type: 'tertiary', addresstype: 'tertiary' };
  expect(detail({ ...road, ...lisbon })).toBe('Street · Lisbon, Portugal');
  const land = { category: 'landuse', type: 'retail', addresstype: 'retail' };
  expect(detail({ ...land, ...lisbon })).toBe('Lisbon, Portugal');
  const stop = { category: 'highway', type: 'bus_stop', addresstype: 'highway' };
  expect(detail({ ...stop, ...lisbon })).toBe('Bus stop · Lisbon, Portugal');
});

test('small places say which town or village they are in', () => {
  const where = (address: object) => read(feature({ name: 'Castle', address }))[0].detail;
  expect(where({ village: 'Monsanto', state: 'Centro', country: 'Portugal' })).toBe(
    'Attraction · Monsanto, Centro, Portugal',
  );
  expect(where({ county: 'Kerry', country: 'Ireland' })).toBe('Attraction · Kerry, Ireland');
  expect(read(feature({ name: 'Castle' }))[0].detail).toBe('Attraction');
});

test('a city doesn’t repeat its own name, and an address uses its street', () => {
  expect(read(feature({ name: 'Lisbon', type: 'city', ...lisbon }))[0].detail).toBe(
    'City · Portugal',
  );
  const address = { road: 'Rua Augusta', house_number: '12', ...lisbon.address };
  expect(read(feature({ name: '', type: 'house', address }))[0].name).toBe('Rua Augusta 12');
});

test('the same place twice is shown once', () => {
  const tower = { name: 'Belém Tower', ...lisbon };
  expect(read(feature(tower), feature({ ...tower, osm_id: 2 }), feature(tower))).toHaveLength(1);
  expect(read(feature(tower), feature({ ...tower, osm_id: 2, address: { city: 'Porto' } }))).toHaveLength(2);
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
