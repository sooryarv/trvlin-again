import { useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BigGlobe } from '@/globe';
import { canBackUp, changeTrips, closeExample, openExample, useExample } from '@/storage';
import { spacing, text, useColors } from '@/theme';
import { addTrip, groupOf, newId, sampleTrips } from '@/trips';

import { useOpenBackup } from './Backup';
import { Button } from './Button';
import { PageTitle } from './PageTitle';
import { Screen } from './Screen';
import { StartTicket } from './StartTicket';
import { sendToList } from './useArrival';
import { useToday } from './useToday';
import { useUnroll } from './useUnroll';

type ViewRef = ComponentRef<typeof View>;

/** What someone sees before their first trip: what this is, and three ways to begin. */
export function FrontPage() {
  const router = useRouter();
  const colors = useColors();
  const today = useToday();
  const isOnTop = useIsFocused();
  const { hasOwnTrips } = useExample();
  const { problem, open } = useOpenBackup();
  // Coming from the example, someone has already said they want to start.
  const { start } = useLocalSearchParams<{ start?: string }>();
  const [hasOpened, setHasOpened] = useState(false);
  const isOpen = hasOpened || start === 'open';

  const sky = useRef<ViewRef>(null);
  const words = useRef<ViewRef>(null);
  const ticket = useRef<ViewRef>(null);
  const cover = useRef<ViewRef>(null);
  const stub = useRef<ViewRef>(null);
  const remember = useUnroll({ sky, words, ticket, cover, stub }, isOpen);

  // Whatever someone starts here has to be theirs, and not a part of the example.
  useEffect(() => {
    if (isOnTop) closeExample();
  }, [isOnTop]);

  const goToList = () => router.dismissTo('/');

  function startTrip(name: string) {
    const id = newId();
    sendToList(id, { sky, ticket });
    const trip = { id, name, startDate: null, endDate: null };
    void changeTrips((data) => addTrip(data, trip, today)).then(goToList);
  }

  async function seeExample() {
    const example = sampleTrips(today);
    // The one that's planned but hasn't begun shows the most, so that's where it opens.
    const first = example.trips.find((trip) => groupOf(trip, today) === 'upcoming');
    await openExample(example);
    router.push(first ? `/trip/${first.id}` : '/');
  }

  return (
    <Screen isCover>
      <View ref={sky} style={[styles.sky, isOpen ? styles.low : styles.high]}>
        <BigGlobe isTurning={isOnTop && !isOpen} />
      </View>

      <View ref={words}>
        <PageTitle tab="Trvlin Again" isCentered>
          Plan trips like an expedition
        </PageTitle>
        <Text style={[text.body, styles.about, { color: colors.secondaryText }]}>
          Plan each day and see it on a map. No account needed.
        </Text>

        <StartTicket
          isOpen={isOpen}
          onOpen={() => {
            remember();
            setHasOpened(true);
          }}
          onStart={startTrip}
          {...{ ticket, cover, stub }}
        />

        <View style={styles.others}>
          <Button label="See an example" onPress={() => void seeExample()} />
          {canBackUp && (
            <Button
              label="Open a backup"
              onPress={() => void open().then((isDone) => isDone && goToList())}
            />
          )}
          {hasOwnTrips && <Button label="Your trips" onPress={goToList} />}
        </View>
        <Text role="status" style={[text.body, styles.centered, { color: colors.accent }]}>
          {problem}
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  // The globe hangs from above and ends a little before the words begin.
  sky: { marginBottom: spacing.xl },
  high: { flexGrow: 1, minHeight: 180 },
  // Leaves room for the keyboard. On a tall screen there's more to spare, so the ticket stays
  // nearer the middle.
  low: { minHeight: 72, ...({ height: 'calc(55vh - 360px)' } as object) },
  about: {
    textAlign: 'center',
    marginTop: spacing.s,
    marginBottom: 20,
    // On the website, both lines get about as many words.
    ...({ textWrap: 'balance' } as object),
  },
  others: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: spacing.l,
  },
  centered: { textAlign: 'center' },
});
