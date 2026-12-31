import { useRef, useState } from 'react';
import type { ComponentRef, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { TextInput, ViewStyle } from 'react-native';

import { paperMarks } from '@/paper';
import { usePlaceSearch } from '@/search';
import type { FoundPlace } from '@/search';
import { spacing, useColors } from '@/theme';
import type { Stop, Trip } from '@/trips';

import { ActionSheet } from './ActionSheet';
import { Button } from './Button';
import { dayLabel, daysOf } from './dayNames';
import type { Day } from './dayNames';
import { SearchField } from './SearchField';
import { SearchResults } from './SearchResults';

/** A place to add. It has no pin if it was only a name. */
export type NewPlace = Pick<Stop, 'name' | 'latitude' | 'longitude'>;

type Props = {
  trip: Trip;
  /**
   * The place that needs a pin, if the search is for that. Give this component a new
   * key when it changes, so the field starts with that place's name.
   */
  pinning: Stop | null;
  /** Where a place already is in the trip, in words, if it's there. */
  whereIs: (place: NewPlace & { latitude: number; longitude: number }) => string | null;
  onAdd: (place: NewPlace, day: Day) => void;
  onPin: (stop: Stop, place: FoundPlace) => void;
  /** The results appear at the top of the page, so go there. */
  onStart: () => void;
  /** The page below is back. */
  onEnd: () => void;
  /** What's on the page when nobody is searching. */
  children: ReactNode;
};

/** A search field that stays in view. Its results take the place of the page below it. */
export function PlaceSearch({
  trip,
  pinning,
  whereIs,
  onAdd,
  onPin,
  onStart,
  onEnd,
  children,
}: Props) {
  const colors = useColors();
  const { search, start, stop } = usePlaceSearch();
  const [words, setWords] = useState(pinning?.name ?? '');
  const [isFocused, setIsFocused] = useState(false);
  const [adding, setAdding] = useState<NewPlace | null>(null);
  const field = useRef<ComponentRef<typeof TextInput>>(null);

  function submit(wanted: string) {
    if (!wanted.trim()) return;
    void start(wanted.trim());
    onStart();
  }

  function close() {
    field.current?.blur();
    setWords('');
    stop();
    onEnd();
  }

  const canClose = isFocused || words !== '' || search.status !== 'off' || pinning !== null;

  return (
    <>
      <View
        {...paperMarks.card}
        // The field covers what scrolls under it. The button beside it needs some paper for that.
        style={[styles.bar, canClose && { backgroundColor: colors.background }]}
      >
        <SearchField
          ref={field}
          label="Search places"
          value={words}
          onChange={setWords}
          onSubmit={() => submit(words)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          // The name may be the place itself, or "Dinner with Ana". Typing replaces it.
          autoFocus={pinning !== null}
          selectTextOnFocus={pinning !== null}
        />
        {canClose && (
          <Button label={search.status === 'off' || pinning ? 'Cancel' : 'Done'} onPress={close} />
        )}
      </View>

      {pinning ? (
        <SearchResults
          title={`Where is ${pinning.name}?`}
          verb="Choose"
          hint="Search for the place or its address. The name you gave it stays the same."
          tip="add the city"
          search={search}
          whereIs={whereIs}
          onChoose={(place) => {
            onPin(pinning, place);
            close();
          }}
          onRetry={submit}
        />
      ) : search.status === 'off' ? (
        children
      ) : (
        <SearchResults
          title="Results"
          verb="Add"
          tip="add the city"
          search={search}
          whereIs={whereIs}
          onChoose={({ name, latitude, longitude }) => setAdding({ name, latitude, longitude })}
          onChooseName={(name) => setAdding({ name, latitude: null, longitude: null })}
          onRetry={submit}
        />
      )}

      {adding && (
        <ActionSheet
          title={`Add ${adding.name} to`}
          actions={daysOf(trip).map((day) => ({
            label: dayLabel(trip, day),
            onPress: () => onAdd(adding, day),
          }))}
          onClose={() => setAdding(null)}
        />
      )}
    </>
  );
}

/** Styles only the website has. The phone app will use Apple's own search bar instead. */
const web = (style: object) => style as ViewStyle;

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.m,
    marginTop: spacing.s,
    paddingVertical: spacing.s,
    // The space above the field scrolls away, so the days go straight under the field.
    ...web({ position: 'sticky', top: -spacing.s, zIndex: 2 }),
  },
});
