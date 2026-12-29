import type { ReactNode } from 'react';

export type Coordinates = { latitude: number; longitude: number };

/** A place to pin on the map. */
export type MapStop = Coordinates & { id: string; name: string };

export type MapViewProps = {
  /** Pinned in this order. The map moves to show them all whenever they change. */
  stops?: MapStop[];
  /** Whether these are one day's stops, numbered from 1 and joined by a dashed trail. */
  isTrail?: boolean;
  /** The stop to make stand out. */
  chosenId?: string | null;
  /** How much of the bottom is behind something else, in points. Pins and the credit stay above it. */
  covered?: number;
  /** Called when someone taps a pin. */
  onChoose?: (stop: MapStop) => void;
  /** Shown on top of the map. */
  children?: ReactNode;
};
