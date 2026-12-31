import { useRef, useState } from 'react';
import type { ComponentRef, RefObject } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { MIN_TOUCH, spacing, text, textSize, useColors } from '@/theme';
import type { Dates } from '@/trips';

import { DateBoxes } from './DateBoxes';
import { focusStill } from './focusStill';
import { Cross } from './GroupMark';
import { Notches } from './Notches';
import { useUnroll } from './useUnroll';

type ViewRef = ComponentRef<typeof View>;

type Props = {
  isOpen: boolean;
  onOpen: () => void;
  /** Called with a name that isn't empty. The dates can be. */
  onStart: (name: string, dates: Dates) => void;
  /** For the ticket's flight to the list. */
  ticket: RefObject<ViewRef | null>;
};

/** A button that opens into a blank ticket. One word is enough for a first trip. */
export function StartTicket({ isOpen, onOpen, onStart, ticket }: Props) {
  const colors = useColors();
  const field = useRef<ComponentRef<typeof TextInput>>(null);
  const [name, setName] = useState('');
  const [dates, setDates] = useState<Dates>({ startDate: null, endDate: null });
  const [isFocused, setIsFocused] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  // With large text the stub no longer fits beside the main part and drops below it.
  const [width, setWidth] = useState(0);
  const [stacked, setStacked] = useState(false);
  const paper = { backgroundColor: colors.card, borderColor: colors.line };

  const whole = useRef<ViewRef>(null);
  const shadow = useRef<ViewRef>(null);
  const cover = useRef<ViewRef>(null);
  const stub = useRef<ViewRef>(null);
  const blank = useRef<ViewRef>(null);
  const word = useRef<ComponentRef<typeof Text>>(null);
  const rest = useRef<ComponentRef<typeof Text>>(null);
  const unroll = useUnroll({ whole, shadow, ticket, cover, stub, blank, word, rest });

  function press() {
    if (!isOpen) {
      // An iPhone only brings up the keyboard during the tap itself, so the field is always here.
      unroll(onOpen, () => focusStill(field));
    } else if (name.trim()) {
      field.current?.blur();
      onStart(name.trim(), dates);
    } else {
      setProblem('Give the trip a name.');
      focusStill(field);
    }
  }

  return (
    <View ref={whole}>
      {isOpen && <View ref={shadow} aria-hidden style={[StyleSheet.absoluteFill, styles.shadow]} />}
      <View
        ref={ticket}
        onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
        style={styles.ticket}
      >
        <View
          aria-hidden={!isOpen}
          // The stub is below once the main part has the whole width to itself.
          onLayout={({ nativeEvent }) => setStacked(isOpen && nativeEvent.layout.width > width - 2)}
          style={
            isOpen
              ? [styles.paper, paper, stacked ? styles.paperAbove : styles.paperBeside]
              : styles.folded
          }
        >
          {!problem && (
            <Text aria-hidden style={[text.footnote, { color: colors.secondaryText }]}>
              Where to first?
            </Text>
          )}
          <Text role="status" style={[text.footnote, styles.problem, { color: colors.accent }]}>
            {problem}
          </Text>
          <TextInput
            ref={field}
            aria-label="Where to first?"
            tabIndex={isOpen ? 0 : -1}
            value={name}
            onChangeText={(next) => {
              setName(next);
              setProblem(null);
            }}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            onSubmitEditing={press}
            placeholder="Lisbon, maybe"
            placeholderTextColor={colors.secondaryText}
            autoCapitalize="words"
            autoComplete="off"
            enterKeyHint="go"
            style={[
              text.title,
              styles.field,
              { color: colors.text, borderColor: isFocused ? colors.accent : colors.line },
            ]}
          />
          {/* Only once it's open, so nobody gets to them before they see them. */}
          {isOpen && (
            <DateBoxes dates={dates} onChange={setDates} onProblem={setProblem} isOnTicket />
          )}
          <View aria-hidden style={styles.way}>
            <View style={[styles.dashes, { borderColor: colors.line }]} />
            <Cross size={12} color={colors.accent} />
          </View>
          {isOpen && <Notches side={stacked ? 'bottom' : 'right'} line={colors.line} />}
        </View>

        {/* The red paper that's pulled back while it opens. */}
        <View
          ref={cover}
          aria-hidden
          style={[StyleSheet.absoluteFill, styles.cover, { backgroundColor: colors.accent }]}
        />

        <View ref={stub} style={isOpen ? styles.stub : styles.whole}>
          <Pressable
            role="button"
            onPress={press}
            style={({ pressed }) => [
              styles.button,
              { backgroundColor: colors.accent, borderColor: colors.accent },
              isOpen && [
                stacked ? styles.buttonBelow : styles.buttonBeside,
                // The line you'd tear along.
                stacked ? { borderTopColor: colors.line } : { borderLeftColor: colors.line },
              ],
              pressed && styles.pressed,
            ]}
          >
            {isOpen && <Notches side={stacked ? 'top' : 'left'} line={colors.line} over={2} />}
            {/* Red over the line and the notches, until the ticket is nearly there. */}
            <View
              ref={blank}
              aria-hidden
              style={[styles.blank, styles.cover, { backgroundColor: colors.accent }]}
            />
            <Text ref={word} style={[text.headline, styles.label, { color: colors.onAccent }]}>
              Start
              <Text ref={rest} aria-hidden={isOpen} style={isOpen && styles.rest}>
                {' a trip'}
              </Text>
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

/** The same corners as a pass in the list. */
const CORNER = 14;

const styles = StyleSheet.create({
  // Wrapping is what drops the stub below when the two parts don't fit side by side.
  ticket: { flexDirection: 'row', flexWrap: 'wrap' },
  folded: { ...StyleSheet.absoluteFill, opacity: 0, overflow: 'hidden', pointerEvents: 'none' },
  paper: {
    flexGrow: 999,
    flexShrink: 1,
    flexBasis: textSize(190),
    paddingHorizontal: spacing.m,
    paddingVertical: 14,
    borderWidth: 1,
    borderRadius: CORNER,
  },
  paperBeside: { borderRightWidth: 0, borderTopRightRadius: 0, borderBottomRightRadius: 0 },
  paperAbove: { borderBottomWidth: 0, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  field: {
    width: '100%',
    minHeight: MIN_TOUCH,
    borderBottomWidth: 2,
    // Only the website knows this style. The line under it turns red instead.
    ...({ outlineStyle: 'none' } as object),
  },
  way: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 14, marginTop: spacing.s },
  dashes: { flex: 1, borderTopWidth: 2, borderStyle: 'dashed' },
  problem: { fontWeight: '600' },
  // It lies on the globe instead of on paper, so it needs an edge.
  shadow: { borderRadius: CORNER, boxShadow: '0 6px 14px rgba(0, 0, 0, 0.35)' },
  cover: { opacity: 0, pointerEvents: 'none' },
  blank: { position: 'absolute', top: -2, right: -2, bottom: -2, left: -2 },
  whole: { flexGrow: 1 },
  stub: { flexGrow: 1, flexShrink: 0, flexBasis: textSize(104) },
  button: {
    flexGrow: 1,
    justifyContent: 'center',
    minHeight: MIN_TOUCH + 6,
    paddingHorizontal: 14,
    paddingVertical: spacing.s,
    borderWidth: 1,
    borderRadius: CORNER,
  },
  buttonBeside: {
    borderLeftWidth: 2,
    borderLeftStyle: 'dashed',
    borderTopLeftRadius: 0,
    borderBottomLeftRadius: 0,
  } as ViewStyle,
  buttonBelow: {
    borderTopWidth: 2,
    borderTopStyle: 'dashed',
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
  } as ViewStyle,
  // As wide as its words, so the animation knows where they are.
  label: { position: 'relative', alignSelf: 'center', textAlign: 'center' },
  rest: { position: 'absolute', left: '100%', opacity: 0, ...({ whiteSpace: 'pre' } as object) },
  pressed: { opacity: 0.6 },
});
