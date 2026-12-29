import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { canBackUp, changeTrips, chooseBackup, forgetUndo, saveBackup, useTrips } from '@/storage';
import { spacing, text, useColors } from '@/theme';
import { mergeTrips, TripDataError } from '@/trips';
import type { DateText } from '@/trips';

import { Button } from './Button';
import { count } from './dateRange';

/** Saves every trip to a file, or brings trips back from one. */
export function Backup({ today }: { today: DateText }) {
  const colors = useColors();
  const { data } = useTrips();
  const [problem, setProblem] = useState<string | null>(null);
  if (!canBackUp) return null;

  async function open() {
    // Clear old messages, so whatever shows next is about this file.
    setProblem(null);
    forgetUndo();
    try {
      const backup = await chooseBackup();
      if (!backup) return;
      const added = `${count(backup.trips.length, 'trip')} opened from the backup`;
      await changeTrips((latest) => mergeTrips(latest, backup), added);
    } catch (error) {
      const reason = error instanceof TripDataError ? error.message : 'The file couldn’t be read.';
      setProblem(`${reason} Your trips haven’t changed.`);
    }
  }

  return (
    <View style={[styles.section, { borderColor: colors.line }]}>
      <Text style={[text.footnote, styles.words, { color: colors.secondaryText }]}>
        Trips are saved in this browser only. A backup keeps them safe, or moves them to another
        device.
      </Text>
      <View style={styles.buttons}>
        {data.trips.length > 0 && (
          <Button label="Save a backup" onPress={() => void saveBackup(data, today)} />
        )}
        <Button label="Open a backup" onPress={() => void open()} />
      </View>
      <Text role="status" style={[text.body, styles.words, { color: colors.accent }]}>
        {problem}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: spacing.xl, paddingTop: spacing.m, borderTopWidth: 1 },
  words: { textAlign: 'center' },
  buttons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: spacing.l,
  },
});
