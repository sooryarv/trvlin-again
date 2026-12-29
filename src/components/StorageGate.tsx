import type { ReactNode } from 'react';
import { Text } from 'react-native';

import { useTrips } from '@/storage';
import type { TripState } from '@/storage';
import { text, useColors } from '@/theme';

import { Screen } from './Screen';

type Problem = Exclude<TripState['status'], 'loading' | 'ready'>;

const PROBLEMS: Record<Problem, [title: string, advice: string]> = {
  newer: [
    'Please reload the app',
    'Your trips were saved by a newer version than this one. Nothing has been changed.',
  ],
  broken: [
    'Your trips can’t be opened',
    'They’re still saved on this device, but something in them isn’t right. Nothing has been changed.',
  ],
  blocked: [
    'Trips can’t be saved here',
    'This browser is blocking storage. Allow cookies for this site in the browser’s settings, then reload.',
  ],
};

/** Shows the app once the saved trips are open, or says why they can't be. */
export function StorageGate({ children }: { children: ReactNode }) {
  const colors = useColors();
  const { status } = useTrips();

  if (status === 'loading') return null;
  if (status === 'ready') return children;
  const [title, advice] = PROBLEMS[status];
  return (
    <Screen>
      <Text role="heading" aria-level={1} style={[text.title, { color: colors.text }]}>
        {title}
      </Text>
      <Text style={[text.body, { color: colors.secondaryText }]}>{advice}</Text>
    </Screen>
  );
}
