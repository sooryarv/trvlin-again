import { useIsFocused } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import type { ComponentRef, ReactNode, Ref } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { TextInput, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Nation } from '@/countries';
import type { RestOn } from '@/globe';
import type { FoundPlace } from '@/search';
import { changeQuietly, changeTrips, useTrips } from '@/storage';
import { MIN_TOUCH, spacing, text, useColors } from '@/theme';
import { addCountry, finishQuestions, removeCountry } from '@/trips';

import { Button } from './Button';
import { CountryCard } from './CountryCard';
import { CountryRow } from './CountryRows';
import { nations } from './countryWords';
import { focusHere } from './focusHere';
import { focusStill } from './focusStill';
import { countryOf, moveHome, useCitySearch } from './homeCity';
import type { Scroller } from './Screen';
import { SearchField } from './SearchField';
import { SearchResults } from './SearchResults';
import { Sheet } from './Sheet';
import type { SheetSize } from './sheetHeights';
import { useFocusBack } from './useFocusBack';
import { useReduceMotion } from './useReduceMotion';

type Props = {
  /** Turns the globe behind the pane to a place, or with null back to where it rests. */
  onTurn: (to: RestOn | null) => void;
  /** Told how much of the screen the pane covers, and 0 once it goes. */
  onCover: (height: number) => void;
  /** Someone couldn't answer, because the search didn't work. They're asked again next time. */
  onPostpone: () => void;
};

/** Long enough to see your ticket land first, in milliseconds. */
const LANDED = 900;
/** How long the pane takes to slide away. */
const LEAVING = 300;
/** How much of the screen each question takes. The list of countries needs more room. */
const SHARE = { home: 0.5, countries: 0.58 };
/** How much of a question always shows above its button. With large text the pane gets taller. */
const ROOM = 190;
const LABELS: Record<SheetSize, string> = {
  small: 'Show the question',
  half: 'Make this taller',
  tall: 'Make this smaller',
};

/**
 * Two questions after your first trip: where you live and where you've been. The first needs an
 * answer, the second has Skip, and they never come again. The globe above them shows each answer
 * right away.
 */
export function WelcomeQuestions(props: Props) {
  const isOnTop = useIsFocused();
  const [isUp, setIsUp] = useState(false);

  useEffect(() => {
    if (isUp || !isOnTop) return;
    const timer = setTimeout(() => setIsUp(true), LANDED);
    return () => clearTimeout(timer);
  }, [isUp, isOnTop]);

  return isUp && <Questions {...props} />;
}

function Questions({ onTurn, onCover, onPostpone }: Props) {
  const colors = useColors();
  const { home } = useTrips().data.profile;
  const reduceMotion = useReduceMotion();
  const [question, setQuestion] = useState<'home' | 'countries'>('home');
  const [size, setSize] = useState<SheetSize>('half');
  const [isLeaving, setIsLeaving] = useState(false);
  const [endHeight, setEndHeight] = useState(0);
  const heading = useRef<ComponentRef<typeof View>>(null);
  useFocusBack();

  // A new question starts at its title, like a new page.
  useEffect(() => focusHere(heading), [question]);

  function leave(andThen: () => void) {
    onTurn(null);
    onCover(0);
    setIsLeaving(true);
    setTimeout(andThen, reduceMotion ? 0 : LEAVING);
  }

  return (
    <View
      role="dialog"
      aria-modal={!home}
      aria-label="Two questions about you"
      style={[StyleSheet.absoluteFill, styles.room]}
    >
      <Sheet
        size={size}
        onResize={setSize}
        onSettle={(height) => size === 'half' && !isLeaving && onCover(height)}
        isLeaving={isLeaving}
        share={SHARE[question]}
        least={endHeight + ROOM}
        staysUp={!home}
        labels={LABELS}
        header={
          <View style={styles.header}>
            <Text style={[text.footnote, { color: colors.secondaryText }]}>
              {question === 'home' ? 'Question 1 of 2' : 'Question 2 of 2'}
            </Text>
            <View ref={heading} role="heading" aria-level={2} tabIndex={-1} style={styles.title}>
              <Text style={[text.title, { color: colors.text }]}>
                {question === 'home' ? 'Where’s home?' : 'Where have you been?'}
              </Text>
            </View>
          </View>
        }
      >
        {question === 'home' ? (
          <HomeQuestion
            onTurn={onTurn}
            onResize={setSize}
            onEnd={setEndHeight}
            onNext={() => {
              setSize('half');
              setQuestion('countries');
            }}
            onPostpone={() => leave(onPostpone)}
          />
        ) : (
          <CountriesQuestion
            onTurn={onTurn}
            onResize={setSize}
            onEnd={setEndHeight}
            onNext={() => leave(() => void changeQuietly(finishQuestions))}
          />
        )}
      </Sheet>
    </View>
  );
}

type QuestionProps = Pick<Props, 'onTurn'> & {
  onResize: (size: SheetSize) => void;
  /** Told how tall the part with the button is. */
  onEnd: (height: number) => void;
  onNext: () => void;
};

function HomeQuestion({
  onTurn,
  onResize,
  onEnd,
  onNext,
  onPostpone,
}: QuestionProps & Pick<Props, 'onPostpone'>) {
  const colors = useColors();
  const { profile, countries } = useTrips().data;
  const { home } = profile;
  const { search, words, setWords, isOn, submit, cancel } = useCitySearch();
  const [isTyping, setIsTyping] = useState(false);
  const [isChanging, setIsChanging] = useState(false);
  /** The country that was ticked along with home. If that was the wrong city, it goes again. */
  const [tickedToo, setTickedToo] = useState<string | null>(null);
  const field = useRef<ComponentRef<typeof TextInput>>(null);
  const scroller = useRef<Scroller>(null);
  const isAsking = !home || isChanging;
  const isBusy = isTyping || isOn;

  function close() {
    cancel();
    scroller.current?.scrollTo({ y: 0, animated: false });
    onResize('half');
  }

  function choose(city: FoundPlace) {
    const { latitude, longitude } = city;
    const code = countryOf(city)?.code ?? null;
    const had = countries.some((country) => country.code === code && country.list === 'visited');
    void changeTrips((data) =>
      moveHome(tickedToo ? removeCountry(data, tickedToo, 'visited') : data, city),
    );
    setTickedToo(had && code !== tickedToo ? null : code);
    setIsChanging(false);
    close();
    onTurn({ latitude, longitude });
  }

  return (
    <>
      <Page ref={scroller}>
        {isAsking ? (
          <>
            {!isBusy && (
              <Text style={[text.body, { color: colors.text }]}>
                When you’re not on a trip, the globe rests here. A city is enough, never your
                address.
              </Text>
            )}
            <View style={styles.search}>
              <PaneField
                ref={field}
                label="Search for your city"
                value={words}
                onChange={setWords}
                onSubmit={() => submit()}
                onFocus={() => {
                  setIsTyping(true);
                  onResize('tall');
                }}
                onBlur={() => {
                  setIsTyping(false);
                  if (!words.trim()) onResize('half');
                }}
              />
              {(isOn || words !== '') && <Button label="Cancel" onPress={close} />}
            </View>
            {isOn && (
              <SearchResults
                title="Which one?"
                verb="Choose"
                tip="try a bigger town nearby"
                search={search}
                onChoose={choose}
                onRetry={submit}
              />
            )}
            {!isBusy && (
              <Text style={[text.footnote, { color: colors.secondaryText }]}>
                You can change it later, in Settings.
              </Text>
            )}
          </>
        ) : (
          <>
            <View style={[styles.home, { backgroundColor: colors.card, borderColor: colors.line }]}>
              <Text style={[text.headline, styles.city, { color: colors.text }]}>{home.name}</Text>
              <Button
                label="Change"
                accessibilityLabel="Change your home"
                onPress={() => setIsChanging(true)}
              />
            </View>
            <Text style={[text.footnote, { color: colors.secondaryText }]}>
              The globe rests here when you’re not on a trip.
            </Text>
          </>
        )}
      </Page>
      <End onHeight={onEnd}>
        {home ? (
          <Button label="Next" kind="filled" onPress={onNext} />
        ) : (
          // The only way around an answer, for when nobody could give one.
          search.status === 'failed' && <Button label="Ask me next time" onPress={onPostpone} />
        )}
      </End>
    </>
  );
}

function CountriesQuestion({ onTurn, onResize, onEnd, onNext }: QuestionProps) {
  const { countries } = useTrips().data;
  const [typed, setTyped] = useState('');
  const field = useRef<ComponentRef<typeof TextInput>>(null);
  const scroller = useRef<Scroller>(null);
  const visited = countries.filter(({ list }) => list === 'visited').map(({ code }) => code);

  function close() {
    setTyped('');
    field.current?.blur();
    scroller.current?.scrollTo({ y: 0, animated: false });
    onResize('half');
  }

  function toggle({ code }: Nation) {
    const isOn = visited.includes(code);
    const change = isOn ? removeCountry : addCountry;
    void changeTrips((data) => change(data, code, 'visited'));
    if (!isOn) onTurn({ country: code });
    // After typing its name, you'd like to see the globe turn to it.
    if (typed) close();
  }

  return (
    <>
      <Page ref={scroller}>
        <View style={styles.search}>
          <PaneField
            ref={field}
            label="Find a country"
            value={typed}
            onChange={setTyped}
            onFocus={() => onResize('tall')}
            onBlur={() => !typed.trim() && onResize('half')}
          />
          {typed !== '' && <Button label="Clear" onPress={close} />}
        </View>
        <CountryCard
          typed={typed}
          chosen={visited}
          hasTotals
          row={(nation) => (
            <CountryRow
              key={nation.code}
              name={nation.name}
              isOn={visited.includes(nation.code)}
              onPress={() => toggle(nation)}
            />
          )}
        />
      </Page>
      <End onHeight={onEnd}>
        {visited.length > 0 ? (
          <Button label={`Done, ${nations(visited.length)}`} kind="filled" onPress={onNext} />
        ) : (
          <Button label="Skip" onPress={onNext} />
        )}
      </End>
    </>
  );
}

type FieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  onFocus: () => void;
  onBlur: () => void;
  ref: Ref<ComponentRef<typeof TextInput>> & { current: ComponentRef<typeof TextInput> | null };
};

/**
 * A field in a pane that gets taller for it, so it's clear of an iPhone's keyboard. A tap goes
 * to a button in front of it, because Safari would move the whole page for a field that's still
 * on its way up.
 */
function PaneField({ ref, onFocus, onBlur, ...props }: FieldProps) {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View style={styles.field}>
      <SearchField
        {...props}
        ref={ref}
        selectTextOnFocus
        onFocus={() => {
          setIsFocused(true);
          onFocus();
        }}
        onBlur={() => {
          setIsFocused(false);
          onBlur();
        }}
      />
      {!isFocused && (
        <Pressable
          aria-hidden
          tabIndex={-1}
          onPress={() => focusStill(ref)}
          style={StyleSheet.absoluteFill}
        />
      )}
    </View>
  );
}

/** What scrolls in the pane. */
function Page({ children, ref }: { children: ReactNode; ref: Ref<Scroller> }) {
  return (
    <ScrollView
      ref={ref}
      style={styles.scroller}
      contentContainerStyle={styles.page}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

/** The way on, if there is one yet. It stays at the bottom of the pane. */
function End({ children, onHeight }: { children: ReactNode; onHeight: (height: number) => void }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  return (
    <View
      onLayout={({ nativeEvent }) => onHeight(nativeEvent.layout.height)}
      style={[
        styles.end,
        { borderColor: children ? colors.line : 'transparent' },
        { paddingBottom: Math.max(insets.bottom, spacing.s) },
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  // Touches above the pane go through to the globe.
  room: { pointerEvents: 'box-none' },
  header: { paddingHorizontal: spacing.m, paddingTop: spacing.xs, paddingBottom: spacing.s },
  // It's chosen by the app, so it needs no ring. Only the website knows this style.
  title: { outlineStyle: 'none' } as object as ViewStyle,
  scroller: { flex: 1 },
  page: { gap: spacing.m, paddingHorizontal: spacing.m, paddingBottom: spacing.m },
  search: { flexDirection: 'row', alignItems: 'center', gap: spacing.m },
  field: { flex: 1, flexDirection: 'row' },
  home: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    alignContent: 'center',
    justifyContent: 'space-between',
    columnGap: spacing.m,
    minHeight: MIN_TOUCH + spacing.m,
    paddingHorizontal: spacing.m,
    borderWidth: 1,
    borderRadius: 14,
  },
  city: { flexShrink: 1 },
  end: {
    flexShrink: 0,
    paddingHorizontal: spacing.m,
    paddingTop: spacing.s,
    borderTopWidth: 1,
  },
});
