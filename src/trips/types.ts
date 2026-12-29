/** A date as `YYYY-MM-DD` text. Text has no time zone, so it can't shift by a day. */
export type DateText = string;

export type Trip = {
  id: string;
  name: string;
  /** Both dates are set, or both are empty for a trip that's only an idea. */
  startDate: DateText | null;
  endDate: DateText | null;
  /** Whether the "your trip has ended" animation has already played. */
  ticketMomentPlayed: boolean;
};

export type Stop = {
  id: string;
  tripId: string;
  name: string;
  /** Both are set, or both are empty for a place that's only a name. */
  latitude: number | null;
  longitude: number | null;
  /** 1 is the first day of the trip. Empty means Maybe. */
  day: number | null;
  /** The place in its day's order, counting from 0. */
  position: number;
};

/** A day someone wrote something about. Other days have no row. */
export type TripDay = {
  tripId: string;
  /** Counted like a stop's day. It may be past the end of a trip that got shorter. */
  day: number;
  note: string;
};

/** Everything we save. `docs/trip-format.md` describes it for other programs. */
export type TripData = {
  version: typeof FORMAT_VERSION;
  trips: Trip[];
  stops: Stop[];
  days: TripDay[];
};

export const FORMAT_VERSION = 2;

export const NO_TRIPS: TripData = { version: FORMAT_VERSION, trips: [], stops: [], days: [] };
