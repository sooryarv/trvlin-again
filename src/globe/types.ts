import type { Country, TripGroup } from '@/trips';

/** A trip on the globe, or your home. Its group decides the shape and colour of its pin. */
export type GlobePin = {
  id: string;
  name: string;
  group: TripGroup | 'home';
  latitude: number;
  longitude: number;
};

/** Something the globe can turn to: a place, or the middle of a country. */
export type RestOn = { latitude: number; longitude: number } | { country: string };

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
  /** The countries on your lists. Green is where you've been, dotted is where you'd like to go. */
  countries: Country[];
  /** What to come to rest on. */
  restOn: RestOn | null;
  /** What VoiceOver says is on it. */
  label: string;
  /** Called when someone taps the name of a chosen pin. Without it, the name is only a name. */
  onOpen?: (id: string) => void;
};
