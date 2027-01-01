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

/** What distances are shown in. */
export type Distances = 'km' | 'miles';

/** The city you live in, never your address. */
export type Home = { name: string; latitude: number; longitude: number };

/** What's about you, and not about one of your trips. */
export type Profile = {
  /** Empty until you choose, so it can go by your phone's region. */
  distances: Distances | null;
  home: Home | null;
  /** Whether the two questions after your first trip are answered or skipped. They come once. */
  questionsAsked: boolean;
};

/** Where you've been, or where you'd like to go. */
export type CountryList = 'visited' | 'wishlist';

/** A country on one of your lists. One you'd go back to has a row on each. */
export type Country = {
  /** Two capital letters, like "PT". They're the same in every language (ISO 3166-1). */
  code: string;
  list: CountryList;
  /** `YYYY-MM`, or only `YYYY`. Empty if you haven't said, and always on the wishlist. */
  lastVisit: string | null;
};

/** Everything we save. `docs/trip-format.md` describes it for other programs. */
export type TripData = {
  version: typeof FORMAT_VERSION;
  profile: Profile;
  countries: Country[];
  trips: Trip[];
  stops: Stop[];
  days: TripDay[];
};

export const FORMAT_VERSION = 4;

export const NO_PROFILE: Profile = { distances: null, home: null, questionsAsked: false };

export const NO_TRIPS: TripData = {
  version: FORMAT_VERSION,
  profile: NO_PROFILE,
  countries: [],
  trips: [],
  stops: [],
  days: [],
};
