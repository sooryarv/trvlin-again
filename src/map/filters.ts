import type { ExpressionSpecification, FilterSpecification } from 'maplibre-gl';

/** Only features of these kinds, using the map data's own class names. */
export const kind = (...classes: string[]): ExpressionSpecification => [
  'in',
  ['get', 'class'],
  ['literal', classes],
];

export const both = (...filters: ExpressionSpecification[]) =>
  ['all', ...filters] as FilterSpecification;

export const notInTunnel: ExpressionSpecification = ['!=', ['get', 'brunnel'], 'tunnel'];
