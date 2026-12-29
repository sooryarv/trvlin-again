import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { today } from '@/trips';

/** Today's date. It checks again when you come back, in case the app was open overnight. */
export function useToday() {
  const [date, setDate] = useState(() => today());

  useEffect(() => {
    const listener = AppState.addEventListener('change', () => setDate(today()));
    return () => listener.remove();
  }, []);

  return date;
}
