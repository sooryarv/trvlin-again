import { useLocalSearchParams } from 'expo-router';

/** For pages that open from Settings and from the trip list. Back leads to where you were. */
export function useWayBack(): { to: '/' | '/settings'; label: string } {
  const { from } = useLocalSearchParams<{ from?: string }>();
  return from === 'trips' ? { to: '/', label: 'Trips' } : { to: '/settings', label: 'Settings' };
}
