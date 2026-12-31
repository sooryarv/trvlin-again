import { StyleSheet, Text, View } from 'react-native';

import { changeTrips } from '@/storage';
import { spacing, text, useColors } from '@/theme';
import { inUnit, setDistances } from '@/trips';
import type { Distances } from '@/trips';

import { straightLine } from './dayNames';
import { useDistances } from './distances';
import { ListCard } from './ListCard';
import { Segments } from './Segments';

const CHOICES: { value: Distances; label: string }[] = [
  { value: 'km', label: 'Kilometres' },
  { value: 'miles', label: 'Miles' },
];
/** A usual day in a city. */
const EXAMPLE_KM = 3.6;

/** Kilometres or miles, with an example of what the days will say. */
export function DistanceChoice() {
  const colors = useColors();
  const distances = useDistances();

  return (
    <ListCard title="Distances">
      <View style={styles.content}>
        <Segments
          title="Distances"
          options={CHOICES}
          value={distances}
          onPick={(next) => void changeTrips((data) => setDistances(data, next))}
        />
        <Text role="status" style={[text.footnote, { color: colors.secondaryText }]}>
          Like this: {straightLine(inUnit(EXAMPLE_KM, distances).toFixed(1), distances)}
        </Text>
      </View>
    </ListCard>
  );
}

const styles = StyleSheet.create({ content: { gap: spacing.s, padding: spacing.m } });
