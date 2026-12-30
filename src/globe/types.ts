import type { TripGroup } from '@/trips';

/** A trip on the globe. Its group decides the shape and colour of its pin. */
export type GlobePin = {
  id: string;
  name: string;
  group: TripGroup;
  latitude: number;
  longitude: number;
};

export type BigGlobeProps = {
  /** Whether it slowly turns by itself. It never does with Reduce Motion. */
  isTurning: boolean;
  /** Hangs lower, so a phone shows nothing but globe down to its keyboard. */
  isClose?: boolean;
};

export type GlobeProps = {
  /** Starts turned the way the big globe was, for when that shrinks into this one. */
  goesOn?: boolean;
  pins: GlobePin[];
  /** The pin to come to rest on. */
  restOn: string | null;
  /** Called when someone taps the name of a chosen pin. */
  onOpen: (id: string) => void;
};
