import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { canBackUp, changeTrips, chooseBackup, forgetUndo, saveBackup, useTrips } from '@/storage';
import { spacing, text, useColors } from '@/theme';
import { mergeTrips, TripDataError } from '@/trips';
import type { DateText } from '@/trips';

import { CardRow } from './CardRow';
import { count } from './dateRange';
import { ListCard } from './ListCard';

/** Brings trips back from a backup file. `open` answers whether it did. */
export function useOpenBackup() {
  const [problem, setProblem] = useState<string | null>(null);

  async function open(): Promise<boolean> {
    // Clear old messages, so whatever shows next is about this file.
    setProblem(null);
    forgetUndo();
    try {
      const backup = await chooseBackup();
      if (!backup) return false;
      const added = `${count(backup.trips.length, 'trip')} opened from the backup`;
      await changeTrips((latest) => mergeTrips(latest, backup), added);
      return true;
    } catch (error) {
      const reason = error instanceof TripDataError ? error.message : 'The file couldn’t be read.';
      setProblem(`${reason} Your trips haven’t changed.`);
      return false;
    }
  }
  return { problem, open };
}

/** Says what's saved and where, and moves it to a file and back. */
export function Backup({ today }: { today: DateText }) {
  const colors = useColors();
  const { data } = useTrips();
  const { problem, open } = useOpenBackup();
  if (!canBackUp) return null;

  return (
    <ListCard title="What’s saved">
      <Text style={[text.body, styles.words, { color: colors.text }]}>
        Your trips, home and countries are saved in this browser only, and it may clear them if you
        don’t come back for a while. A backup holds all of it. Keep it somewhere safe, or use it to
        move to another device.
      </Text>
      {data.trips.length > 0 && (
        <CardRow label="Save a backup" onPress={() => void saveBackup(data, today)} />
      )}
      <CardRow label="Open a backup" onPress={() => void open()} />
      <Text role="status" style={[text.body, problem && styles.words, { color: colors.accent }]}>
        {problem}
      </Text>
    </ListCard>
  );
}

const styles = StyleSheet.create({
  words: { paddingHorizontal: spacing.m, paddingVertical: 12 },
});
