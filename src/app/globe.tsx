import { useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton } from '@/components/BackButton';
import { globeWords } from '@/components/countryWords';
import { globePins, HOME_PIN, restOfGlobe } from '@/components/globePins';
import { GlobeSheet } from '@/components/GlobeSheet';
import { PageTitle } from '@/components/PageTitle';
import { useToday } from '@/components/useToday';
import { ZoomButtons } from '@/components/ZoomButtons';
import { FullGlobe } from '@/globe';
import type { FullGlobeHandle, GlobePick } from '@/globe';
import { Parchment } from '@/paper';
import { useExample, useTrips } from '@/storage';
import { spacing } from '@/theme';
import { groupTrips } from '@/trips';

/** The globe from the trip list, as big as the screen. */
export default function GlobeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const { data } = useTrips();
  const { isExample } = useExample();
  const globe = useRef<FullGlobeHandle>(null);
  const [picked, setPicked] = useState<GlobePick | null>(null);
  const [isNear, setIsNear] = useState(false);
  /** How much of the globe the card covers at its smallest. The globe waits for it to open. */
  const [covered, setCovered] = useState<number | null>(null);
  const [isLeaving, setIsLeaving] = useState(false);
  const settled = useCallback((_height: number, smallest: number) => setCovered(smallest), []);

  const { countries } = data;
  const { pins, restOn } = useMemo(() => {
    const groups = groupTrips(data.trips, today);
    const pins = globePins(data, groups);
    return { pins, restOn: restOfGlobe(pins, groups) };
  }, [data, today]);
  const trips = pins.filter(({ id }) => id !== HOME_PIN).length;

  function goBack() {
    // First to the whole globe, and only then to the trips.
    if (!isNear) return setIsLeaving(true);
    setPicked(null);
    globe.current?.showAll();
  }

  const fading = covered !== null && !isLeaving ? styles.here : styles.away;
  return (
    // No background of its own, so the trips show behind the globe as it grows and shrinks.
    <View role="main" style={styles.screen}>
      <PageTitle isHidden>Globe</PageTitle>
      <View style={[StyleSheet.absoluteFill, fading]}>
        <Parchment />
      </View>
      <FullGlobe
        ref={globe}
        pins={pins}
        countries={countries}
        restOn={restOn}
        label={globeWords({ trips, home: data.profile.home, countries })}
        picked={picked}
        onPick={setPicked}
        onNear={setIsNear}
        coveredTop={insets.top}
        covered={covered}
        isLeaving={isLeaving}
        // Works even if someone opened this screen straight from a link.
        onLeft={() => router.dismissTo('/')}
      >
        <View
          style={[
            styles.bar,
            fading,
            { top: insets.top + spacing.m },
            { left: insets.left + spacing.m, right: insets.right + spacing.m },
          ]}
        >
          <BackButton hasName to={isNear ? 'World' : 'Trips'} onPress={goBack} />
          <ZoomButtons onZoom={(by) => globe.current?.zoom(by)} />
        </View>
      </FullGlobe>
      <GlobeSheet
        data={data}
        today={today}
        picked={picked}
        onPick={setPicked}
        canEdit={!isExample}
        onSettle={settled}
        isLeaving={isLeaving}
      />
    </View>
  );
}

/** Only the website knows this style. The phone app ignores it. */
const fades = {
  transitionProperty: 'opacity',
  transitionDuration: '450ms',
  transitionTimingFunction: 'ease-in-out',
} as ViewStyle;

const styles = StyleSheet.create({
  screen: { flex: 1, overflow: 'hidden' },
  bar: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    pointerEvents: 'box-none',
  },
  here: { opacity: 1, ...fades },
  away: { opacity: 0, ...fades },
});
