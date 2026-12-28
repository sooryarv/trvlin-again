import type { ReactNode } from 'react';

export type Coordinates = { latitude: number; longitude: number };

/** A place to pin on the map. */
export type MapStop = Coordinates & { id: string; name: string };

export type MapViewProps = {
  /** Pinned in this order, numbered from 1 and joined by a dashed trail. */
  stops?: MapStop[];
  /** A spot to mark that isn't a stop yet. */
  markedSpot?: Coordinates | null;
  /** Called with the location someone tapped. */
  onTap?: (location: Coordinates) => void;
  /** Shown on top of the map. */
  children?: ReactNode;
};
