import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { AboutYou } from '@/components/AboutYou';
import { BackLink } from '@/components/BackLink';
import { Backup } from '@/components/Backup';
import { Button } from '@/components/Button';
import { Credits } from '@/components/Credits';
import { DistanceChoice } from '@/components/DistanceChoice';
import { TrashIcon } from '@/components/icons';
import { PageTitle } from '@/components/PageTitle';
import { Screen } from '@/components/Screen';
import { useToday } from '@/components/useToday';
import { changeTrips } from '@/storage';
import { spacing, text, useColors } from '@/theme';
import { NO_TRIPS } from '@/trips';

/** What's about you, kilometres or miles, what's saved and where, who to thank, and a way to delete it all. */
export default function SettingsScreen() {
  const router = useRouter();
  const colors = useColors();
  const today = useToday();

  function deleteEverything() {
    void changeTrips(() => NO_TRIPS, 'Everything is deleted');
    // Without trips that's the front page. Undo is still there, and brings the list back.
    router.dismissTo('/');
  }

  return (
    <Screen hasTrail left={<BackLink to="/" label="Trips" />}>
      <PageTitle>Settings</PageTitle>
      <View style={styles.cards}>
        <AboutYou />
        <DistanceChoice />
        <Backup today={today} />
        <Credits />
      </View>

      {/* On its own and with a trash can, like "Delete trip". */}
      <View style={styles.apart}>
        <Button label="Delete everything" icon={TrashIcon} onPress={deleteEverything} />
        <Text style={[text.footnote, { color: colors.secondaryText }]}>
          Backups you’ve saved stay where you put them.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  cards: { gap: spacing.m, marginTop: spacing.m },
  apart: { alignItems: 'flex-start', marginTop: spacing.xl },
});
