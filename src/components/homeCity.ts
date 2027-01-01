import { useState } from 'react';

import { COUNTRIES } from '@/countries';
import type { Nation } from '@/countries';
import { usePlaceSearch } from '@/search';
import type { FoundPlace } from '@/search';
import { addCountry, setHome } from '@/trips';
import type { TripData } from '@/trips';

/** Looks for the city you live in, with the words you typed. */
export function useCitySearch() {
  const { search, start, stop } = usePlaceSearch('cities');
  const [words, setWords] = useState('');

  return {
    search,
    words,
    setWords,
    isOn: search.status !== 'off',
    submit(wanted = words) {
      if (wanted.trim()) void start(wanted.trim());
    },
    cancel() {
      setWords('');
      stop();
    },
  };
}

/** The country a city is in, if it's one we list. */
export const countryOf = ({ countryCode }: FoundPlace): Nation | undefined =>
  COUNTRIES.find(({ code }) => code === countryCode);

/** Moves home to a city. You've been to the country you live in, so that's ticked too. */
export function moveHome(data: TripData, city: FoundPlace): TripData {
  const { name, latitude, longitude } = city;
  const moved = setHome(data, { name, latitude, longitude });
  const country = countryOf(city);
  return country ? addCountry(moved, country.code, 'visited') : moved;
}
