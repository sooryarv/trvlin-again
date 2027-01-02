import type { ReactNode, Ref } from 'react';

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
  /** Opens the big globe, which grows out of this one. Without it, a tap says what a pin is. */
  onGrow?: () => void;
};

/** What's picked on the big globe: a country by its code, or a pin by its ID. */
export type GlobePick = { country: string } | { pin: string };

/** What buttons beside the big globe can ask of it. */
export type FullGlobeHandle = {
  /** Closer if it's more than 1, and further away if it's less. */
  zoom: (by: number) => void;
  /** Back to the whole globe. */
  showAll: () => void;
};

export type FullGlobeProps = Pick<GlobeProps, 'pins' | 'countries' | 'restOn' | 'label'> & {
  /** Flies there whenever this changes, also to the same one again. */
  picked: GlobePick | null;
  onPick: (pick: GlobePick | null) => void;
  /** Told whether you're close, so there's a whole globe to go back to. */
  onNear: (isNear: boolean) => void;
  /** How much of the screen is covered, in points. It opens once it knows the bottom. */
  coveredTop: number;
  covered: number | null;
  /** Shrinks back into the small globe, and then calls `onLeft`. */
  isLeaving: boolean;
  onLeft: () => void;
  /** Buttons that float over it. Names keep clear of them. */
  children?: ReactNode;
  ref?: Ref<FullGlobeHandle>;
};
