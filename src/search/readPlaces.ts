import type { FoundPlace } from './types';

type Fields = Record<string, unknown>;

const isFields = (value: unknown): value is Fields => typeof value === 'object' && value !== null;

/**
 * Turns Nominatim's answer into places. It's someone else's server, so nothing is
 * taken on trust: a result without a name or a real location is left out, and an
 * answer that isn't a list of results is an error.
 */
export function readPlaces(answer: unknown, only?: 'cities'): FoundPlace[] {
  if (!isFields(answer) || !Array.isArray(answer.features)) {
    throw new Error('Nominatim sent something that isn’t a list of places');
  }
  const features = only ? withoutParts(answer.features) : answer.features;
  const places = features.map(readPlace).filter((place) => place !== null);
  // The same place can be in the map more than once, for example as a point and as a building.
  return places.filter(
    ({ id, name, detail }, index) =>
      index ===
      places.findIndex((other) => other.id === id || (other.name === name && other.detail === detail)),
  );
}

/** Paris comes back as a city, a suburb and a district. Next to the city, the other two say nothing new. */
function withoutParts(features: unknown[]): unknown[] {
  const isPart = (feature: unknown) =>
    isFields(feature) &&
    isFields(feature.properties) &&
    ['suburb', 'borough', 'city_district'].includes(String(feature.properties.addresstype));
  const placeOf = (feature: unknown) => {
    const place = readPlace(feature);
    return place && `${place.name}, ${place.countryCode}`;
  };
  const cities = new Set(features.filter((feature) => !isPart(feature)).map(placeOf));
  return features.filter((feature) => !isPart(feature) || !cities.has(placeOf(feature)));
}

function readPlace(feature: unknown): FoundPlace | null {
  if (!isFields(feature) || !isFields(feature.properties) || !isFields(feature.geometry)) return null;
  const { properties, geometry } = feature;
  const address = isFields(properties.address) ? properties.address : {};
  const text = (key: string, fields = properties) => {
    const value = fields[key];
    return typeof value === 'string' && value.trim() ? value.trim() : null;
  };

  // Longitude comes first here, the other way round from how people say it.
  const [longitude, latitude] = Array.isArray(geometry.coordinates) ? geometry.coordinates : [];
  if (!isWithin(latitude, 90) || !isWithin(longitude, 180)) return null;

  // A plain address has no name of its own.
  const name =
    text('name') ?? join([text('road', address), text('house_number', address)], ' ');
  if (!name) return null;

  // Which one is filled in depends on how big the place is, and on the country.
  const town = ['city', 'town', 'village', 'municipality', 'county']
    .map((size) => text(size, address))
    .find((part) => part !== null);
  const where = [town ?? null, text('state', address), text('country', address)].filter(
    (part) => part !== name,
  );
  return {
    id: `${text('osm_type') ?? ''}${String(properties.osm_id ?? `${latitude},${longitude}`)}`,
    name,
    detail: join([kindOf(text), join([...new Set(where)], ', ')], ' · '),
    countryCode: text('country_code', address)?.toUpperCase() ?? null,
    latitude,
    longitude,
  };
}

/** What sort of place it is, in words. OpenStreetMap's own labels look like "tram_stop". */
function kindOf(text: (key: string) => string | null): string | null {
  // Streets are sorted by traffic, like "tertiary", which means little to a traveller.
  if (text('category') === 'highway' && text('addresstype') !== 'highway') return 'Street';
  // How the land is used, like "religious" or "retail", doesn't say what the place is.
  if (text('category') === 'landuse') return null;
  const label = text('type');
  // These labels say nothing by themselves, but the address type may be "city" or "suburb".
  const isVague = !label || ['yes', 'administrative'].includes(label);
  const kind = isVague ? text('addresstype') : label;
  if (!kind || ['yes', 'house', 'place'].includes(kind)) return null;
  const words = kind.replaceAll('_', ' ');
  return words[0].toUpperCase() + words.slice(1);
}

const join = (parts: (string | null)[], between: string) => parts.filter(Boolean).join(between);

const isWithin = (value: unknown, limit: number): value is number =>
  typeof value === 'number' && Math.abs(value) <= limit;
