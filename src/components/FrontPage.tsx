import { useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BigGlobe } from '@/globe';
import { canBackUp, changeTrips, closeExample, openExample, useExample } from '@/storage';
import { spacing, text, useColors } from '@/theme';
import { addTrip, groupOf, newId, sampleTrips } from '@/trips';
import type { Dates } from '@/trips';

import { useOpenBackup } from './Backup';
import { Button } from './Button';
import { PageTitle } from './PageTitle';
import { Screen } from './Screen';
import type { Scroller } from './Screen';
import { StartTicket } from './StartTicket';
import { sendToList } from './useArrival';
import { useCloseIn } from './useCloseIn';
import { useToday } from './useToday';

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

  const scroller = useRef<Scroller>(null);
  const sky = useRef<ViewRef>(null);
  const words = useRef<ViewRef>(null);
  const ticket = useRef<ViewRef>(null);
  const remember = useCloseIn({ sky, words }, isOpen);

  // Whatever someone starts here has to be theirs, and not a part of the example.
  useEffect(() => {
    if (isOnTop) closeExample();
  }, [isOnTop]);

  const goToList = () => router.dismissTo('/');

  function startTrip(name: string, dates: Dates) {
    const id = newId();
    sendToList(id, { sky, ticket });
    void changeTrips((data) => addTrip(data, { id, name, ...dates }, today)).then(goToList);
  }

  async function seeExample() {
    const example = sampleTrips(today);
    // The one that's planned but hasn't begun shows the most, so that's where it opens.
    const first = example.trips.find((trip) => groupOf(trip, today) === 'upcoming');
    await openExample(example);
    router.push(first ? `/trip/${first.id}` : '/');
  }

  return (
    <Screen isCover scroller={scroller}>
      <View style={styles.stage}>
        <View ref={sky} style={isOpen ? StyleSheet.absoluteFill : styles.sky}>
          <BigGlobe isTurning={isOnTop} isClose={isOpen} />
        </View>

        {/* VoiceOver can still read these while the globe is close. */}
        <View ref={words} style={isOpen && styles.faded}>
          <Text style={[text.headline, styles.centered, { color: colors.secondaryText }]}>
            Trvlin Again
          </Text>
          <PageTitle tab="Trvlin Again" isCentered>
            Plan trips like an expedition
          </PageTitle>
          <Text style={[text.body, styles.about, { color: colors.secondaryText }]}>
            Plan each day and see it on a map. No account needed.
          </Text>
        </View>

        <View style={isOpen && styles.landing}>
          <StartTicket
            isOpen={isOpen}
            onOpen={() => {
              remember();
              // With large text the button can be further down than the ticket it opens into.
              scroller.current?.scrollTo({ y: 0, animated: false });
              setHasOpened(true);
            }}
            onStart={startTrip}
            ticket={ticket}
          />
        </View>
      </View>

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
    </Screen>
  );
}

const styles = StyleSheet.create({
  stage: { flexGrow: 1 },
  // The globe hangs from above and ends a little before the words begin. On a phone that's held
  // sideways it shows less of itself, so the button still fits.
  sky: {
    flexGrow: 1,
    marginBottom: spacing.xl,
    ...({ minHeight: 'min(180px, 36vh)' } as object),
  },
  faded: { position: 'absolute', left: 0, right: 0, opacity: 0, pointerEvents: 'none' },
  // Where the open ticket lies. Its lower edge stays above an iPhone's keyboard.
  landing: {
    marginBottom: spacing.m,
    ...({ marginTop: 'max(24px, 44vh - 10.8rem)' } as object),
  },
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
