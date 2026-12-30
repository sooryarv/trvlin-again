import type { ReactNode } from 'react';

export type Coordinates = { latitude: number; longitude: number };

/** A place to pin on the map. */
export type MapStop = Coordinates & { id: string; name: string };

export type SmallMapProps = {
  stops: MapStop[];
  /** Whether these are one day's stops, joined by a dashed trail. */
  isTrail: boolean;
  /** Stops that were just added, maybe while this map wasn't on the page. Their dots hop once. */
  newIds?: string[];
};

export type MapViewProps = {
  /** Pinned in this order. The map moves to show them all whenever they change. */
  stops?: MapStop[];
  /** Whether these are one day's stops, numbered from 1 and joined by a dashed trail. */
  isTrail?: boolean;
  /** The stop to make stand out. */
  chosenId?: string | null;
  /** How much of the bottom is behind something else, in points. Pins are framed above it. */
  covered?: number;
  /** The same for the top, like a row of buttons. This one can't change later. */
  coveredTop?: number;
  /**
   * The least that's ever covered, if that changes. The map credit sits just above
   * it. The map data's licence lets the credit be covered later, but people have to
   * see it first and be able to find it again.
   */
  leastCovered?: number;
  /**
   * Turn this on to close the map into the small one on the page behind it. `onLeft` says
   * when that's done, or right away if there's no small map.
   */
  isLeaving?: boolean;
  onLeft?: () => void;
  /** Called when someone taps a pin. */
  onChoose?: (stop: MapStop) => void;
  /** Shown on top when the map couldn't load, with a way to try again. Pins stay where they were. */
  failure?: (tryAgain: () => void) => ReactNode;
  /** Shown on top of the map. */
  children?: ReactNode;
};
