import { useEffect, useState } from 'react';

import { loadBorders } from '@/countries';
import type { Borders } from '@/countries';

const known: { borders: Borders | null } = { borders: null };

/** The shape of every country, once someone has one to colour in. Null until it's here. */
export function useBorders(isNeeded: boolean): Borders | null {
  const [borders, setBorders] = useState(known.borders);

  useEffect(() => {
    if (!isNeeded || borders) return;
    let isGone = false;
    loadBorders().then(
      (next) => {
        known.borders = next;
        if (!isGone) setBorders(next);
      },
      // The globe works without colours too, and the next one that opens tries again.
      () => {},
    );
    return () => {
      isGone = true;
    };
  }, [isNeeded, borders]);

  return borders;
}
