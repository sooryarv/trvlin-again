import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

const WAYS = {
  trips: { to: '/', label: 'Trips' },
  globe: { to: '/globe', label: 'Globe' },
  settings: { to: '/settings', label: 'Settings' },
} as const;

/** For pages that open from more than one place. Back leads to where you were. */
export function useWayBack(usually: keyof typeof WAYS) {
  const params = useLocalSearchParams<{ from?: string }>();
  // Coming back from a trip's map leaves the address without it, but the page is still the same.
  const [from] = useState(params.from);
  return from === 'trips' || from === 'globe' ? WAYS[from] : WAYS[usually];
}
