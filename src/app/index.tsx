import { Link, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { count } from '@/components/dateRange';
import { FrontPage } from '@/components/FrontPage';
import { GroupMark } from '@/components/GroupMark';
import { PageTitle } from '@/components/PageTitle';
import { BAR_HEIGHT, Screen } from '@/components/Screen';
import type { Scroller } from '@/components/Screen';
import { SettingsButton } from '@/components/SettingsButton';
import { TripGlobe } from '@/components/TripGlobe';
import { TripPass } from '@/components/TripPass';
import { tripSections } from '@/components/tripSections';
import type { TripSection } from '@/components/tripSections';
import { useArrival } from '@/components/useArrival';
import { useInert } from '@/components/useInert';
import { useReduceMotion } from '@/components/useReduceMotion';
import { useSeen } from '@/components/useSeen';
import { useTicketMoment } from '@/components/useTicketMoment';
import { useToday } from '@/components/useToday';
import { WelcomeQuestions } from '@/components/WelcomeQuestions';
import type { RestOn } from '@/globe';
import { useExample, useTrips } from '@/storage';
import { spacing, text, useColors } from '@/theme';
import { groupTrips } from '@/trips';
import type { TripGroup } from '@/trips';

/** Past trips add up, so only the latest few show at first. */
const PAST_SHOWN = 2;
/** How long the pass that's about to be torn is on the screen first, in milliseconds. */
const LOOK = 500;
/** When the app opens, the globe gets to finish most of its spin before that. */
const SPIN = 2300;

/** The home screen: your trips, or the front page as long as there are none. */
export default function HomeScreen() {
  const { data } = useTrips();
  return data.trips.length > 0 ? <TripList /> : <FrontPage />;
}

/** Every trip on one page, grouped by when it is. */
function TripList() {
  const router = useRouter();
  const colors = useColors();
  const today = useToday();
  const { data } = useTrips();
  const { isExample } = useExample();
  const [showAllPast, setShowAllPast] = useState(false);
  const reduceMotion = useReduceMotion();
  const scroller = useRef<Scroller>(null);
  const page = useRef<ComponentRef<typeof View>>(null);
  const places = useRef<Partial<Record<TripSection['key'], ComponentRef<typeof View> | null>>>({});
  const endedPass = useRef<ComponentRef<typeof View>>(null);
  const globe = useRef<ComponentRef<typeof View>>(null);
  const newPass = useRef<ComponentRef<typeof View>>(null);
  const arrival = useArrival({ globe, pass: newPass });
  const [hasOpened, setHasOpened] = useState(false);
  const [turnTo, setTurnTo] = useState<RestOn | null>(null);
  const [isPostponed, setIsPostponed] = useState(false);
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const groups = groupTrips(data.trips, today);
  const ended = useTicketMoment(data.trips, today);
  const isWhole = ended?.stage === 'whole';
  useSeen(endedPass, isWhole && (hasOpened || reduceMotion), LOOK, () => ended?.tear());

  useEffect(() => {
    const timer = setTimeout(() => setHasOpened(true), SPIN);
    return () => clearTimeout(timer);
  }, []);

  const sections = tripSections(groups, ended);
  const back = sections.find(({ key }) => key === 'back');

  function jumpTo(group: TripGroup) {
    // Measured now, because a trip added or deleted since moves everything below it.
    if (!page.current) return;
    const place = places.current[group] ?? places.current.back;
    place?.measureLayout(page.current, (_x, y) =>
      scroller.current?.scrollTo({ y, animated: !reduceMotion }),
    );
  }

  /** Puts the globe in the middle of what a pane leaves of the screen. Without one, back up. */
  function showGlobeAbove(covered: number) {
    if (!page.current) return;
    const room = window.height - insets.top - BAR_HEIGHT - covered;
    globe.current?.measureLayout(page.current, (_x, y, _width, height) =>
      scroller.current?.scrollTo({
        y: covered ? Math.max(0, y + (height - room) / 2) : 0,
        animated: !reduceMotion,
      }),
    );
  }

  // One thing at a time: a ticket that's being torn has the page to itself.
  const isAsking = !isExample && !data.profile.questionsAsked && !isPostponed && !ended;
  // The first question needs an answer, so nothing behind it works until then.
  useInert(page, isAsking && !data.profile.home);

  return (
    <Screen
      // The trail finds its way around things, so it waits until they're where they belong.
      hasTrail={!arrival.isMoving}
      scroller={scroller}
      // A trip made in the example would be gone afterwards, and settings are about your own.
      left={!isExample && !isAsking && <SettingsButton />}
      right={
        !isExample &&
        !isAsking && <Button label="New trip" bold onPress={() => router.push('/trip/new')} />
      }
      over={
        // The ticket lands first.
        isAsking &&
        !arrival.isMoving && (
          <WelcomeQuestions
            onTurn={setTurnTo}
            onCover={showGlobeAbove}
            onPostpone={() => setIsPostponed(true)}
          />
        )
      }
    >
      <View ref={page}>
        <PageTitle tab="Trvlin Again">Trips</PageTitle>

        <TripGlobe
          ref={globe}
          data={data}
          groups={groups}
          ended={back}
          turnTo={turnTo}
          canOpen={!isAsking}
          goesOn={arrival.isMoving}
          onJump={jumpTo}
        />

        {sections.map(({ key, title, mark, trips }) => {
          const isLong = key === 'past' && trips.length > PAST_SHOWN;
          const shown = isLong && !showAllPast ? trips.slice(0, PAST_SHOWN) : trips;
          return (
            <View
              key={key}
              ref={(section) => {
                places.current[key] = section;
              }}
              // The stub falls over whatever comes next.
              style={[styles.group, key === 'back' && styles.above]}
            >
              <View style={styles.heading}>
                <GroupMark group={mark} />
                <Text role="heading" aria-level={2} style={[text.title, { color: colors.text }]}>
                  {title}
                </Text>
              </View>
              {shown.map((trip) => (
                <Link key={trip.id} href={`/trip/${trip.id}`} asChild>
                  <Pressable
                    ref={
                      key === 'back'
                        ? endedPass
                        : trip.id === arrival.tripId
                          ? newPass
                          : undefined
                    }
                    style={({ pressed }) => pressed && styles.pressed}
                  >
                    <TripPass
                      trip={trip}
                      today={today}
                      ticket={key === 'back' ? (isWhole ? 'whole' : 'torn') : undefined}
                      places={data.stops.filter(({ tripId }) => tripId === trip.id).length}
                    />
                  </Pressable>
                </Link>
              ))}
              {isLong && (
                <Button
                  label={showAllPast ? 'Show fewer' : `See all ${count(trips.length, 'past trip')}`}
                  onPress={() => setShowAllPast(!showAllPast)}
                />
              )}
            </View>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.m, marginTop: spacing.xl },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  above: { zIndex: 1 },
  pressed: { opacity: 0.6 },
});
