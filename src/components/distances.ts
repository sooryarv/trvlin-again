import { useTrips } from '@/storage';
import type { Distances } from '@/trips';

/** The two places where people measure the way somewhere in miles. */
const MILES = ['US', 'GB'];

/** Kilometres or miles, going by the country in a language setting like "en-GB". */
export function distancesFor(locale: string): Distances {
  return locale.split(/[-_]/).some((part) => MILES.includes(part)) ? 'miles' : 'km';
}

/** What someone chose in Settings. Until they do, it goes by their phone. */
export function useDistances(): Distances {
  const { distances } = useTrips().data.profile;
  return distances ?? distancesFor(Intl.DateTimeFormat().resolvedOptions().locale);
}
