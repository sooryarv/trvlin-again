import type { FoundPlace } from './types';

type Fields = Record<string, unknown>;

const isFields = (value: unknown): value is Fields => typeof value === 'object' && value !== null;

/**
 * Turns Photon's answer into places. It's someone else's server, so nothing is
 * taken on trust: a result without a name or a real location is left out, and an
 * answer that isn't a list of results is an error.
 */
export function readPlaces(answer: unknown): FoundPlace[] {
  if (!isFields(answer) || !Array.isArray(answer.features)) {
    throw new Error('Photon sent something that isn’t a list of places');
  }
  const places = answer.features.map(readPlace).filter((place) => place !== null);
  // The same place can be in the map more than once, for example as a point and as a building.
  return places.filter(
    ({ id, name, detail }, index) =>
      index ===
      places.findIndex((other) => other.id === id || (other.name === name && other.detail === detail)),
  );
}

function readPlace(feature: unknown): FoundPlace | null {
  if (!isFields(feature) || !isFields(feature.properties) || !isFields(feature.geometry)) return null;
  const { properties, geometry } = feature;
  const text = (key: string) => {
    const value = properties[key];
    return typeof value === 'string' && value.trim() ? value.trim() : null;
  };

  // Longitude comes first here, the other way round from how people say it.
  const [longitude, latitude] = Array.isArray(geometry.coordinates) ? geometry.coordinates : [];
  if (!isWithin(latitude, 90) || !isWithin(longitude, 180)) return null;

  // A plain address has no name of its own.
  const name = text('name') ?? join([text('street'), text('housenumber')], ' ');
  if (!name) return null;

  const town = text('city') ?? text('county');
  const where = [town, text('state'), text('country')].filter((part) => part !== name);
  return {
    id: `${text('osm_type') ?? ''}${String(properties.osm_id ?? `${latitude},${longitude}`)}`,
    name,
    detail: join([kindOf(text), join([...new Set(where)], ', ')], ' · '),
    latitude,
    longitude,
  };
}

/** What sort of place it is, in words. OpenStreetMap's own labels look like "tram_stop". */
function kindOf(text: (key: string) => string | null): string | null {
  const label = text('osm_value');
  // These labels say nothing by themselves, but Photon may know it's a "city" or a "district".
  const isVague = !label || ['yes', 'administrative'].includes(label);
  const kind = isVague ? text('type') : label;
  if (!kind || ['house', 'other'].includes(kind)) return null;
  const words = kind.replaceAll('_', ' ');
  return words[0].toUpperCase() + words.slice(1);
}

const join = (parts: (string | null)[], between: string) => parts.filter(Boolean).join(between);

const isWithin = (value: unknown, limit: number): value is number =>
  typeof value === 'number' && Math.abs(value) <= limit;
