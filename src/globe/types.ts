import type { TripGroup } from '@/trips';

/** A trip on the globe. Its group decides the shape and colour of its pin. */
export type GlobePin = {
  id: string;
  name: string;
  group: TripGroup;
  latitude: number;
  longitude: number;
};

export type GlobeProps = {
  pins: GlobePin[];
  /** The pin to come to rest on. */
  restOn: string | null;
  /** Called when someone taps the name of a chosen pin. */
  onOpen: (id: string) => void;
};
