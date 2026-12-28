import { Text } from 'react-native';

import { text, useColors } from '@/theme';

import { BackLink } from './BackLink';
import { Screen } from './Screen';

/** Shown when a link leads to a trip that's been deleted, or is on another device. */
export function NoTrip() {
  const colors = useColors();

  return (
    <Screen left={<BackLink to="/" label="Trips" />}>
      <Text role="heading" aria-level={1} style={[text.title, { color: colors.text }]}>
        This trip isn’t here
      </Text>
      <Text style={[text.body, { color: colors.secondaryText }]}>
        It may have been deleted, or saved on another device.
      </Text>
    </Screen>
  );
}
