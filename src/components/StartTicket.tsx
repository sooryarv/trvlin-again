import { useRef, useState } from 'react';
import type { ComponentRef, RefObject } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { MIN_TOUCH, spacing, text, textSize, useColors } from '@/theme';

import { Cross } from './GroupMark';
import { Notches } from './Notches';

type Part = RefObject<ComponentRef<typeof View> | null>;

type Props = {
  isOpen: boolean;
  onOpen: () => void;
  /** Called with a name that isn't empty. */
  onStart: (name: string) => void;
  /** For the animation that unrolls it. */
  ticket: Part;
  cover: Part;
  stub: Part;
};

/** A button that opens into a blank ticket. Fill in a name and it's your first trip. */
export function StartTicket({ isOpen, onOpen, onStart, ticket, cover, stub }: Props) {
  const colors = useColors();
  const field = useRef<ComponentRef<typeof TextInput>>(null);
  const [name, setName] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  // With large text the stub no longer fits beside the main part and drops below it.
  const [width, setWidth] = useState(0);
  const [stacked, setStacked] = useState(false);
  const paper = { backgroundColor: colors.card, borderColor: colors.line };

  function press() {
    if (!isOpen) {
      onOpen();
      // An iPhone only brings up the keyboard during the tap itself, so the field is always here.
      field.current?.focus();
    } else if (name.trim()) {
      field.current?.blur();
      onStart(name.trim());
    } else {
      setProblem('Give the trip a name.');
      field.current?.focus();
    }
  }

  return (
    <View>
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
          <Text aria-hidden style={[text.footnote, { color: colors.secondaryText }]}>
            Where to first?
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
            <Text style={[text.headline, styles.label, { color: colors.onAccent }]}>
              {isOpen ? 'Start' : 'Start a trip'}
            </Text>
            {isOpen && <Notches side={stacked ? 'top' : 'left'} line={colors.line} over={2} />}
          </Pressable>
        </View>
      </View>
      <Text role="status" style={[text.body, styles.label, { color: colors.accent }]}>
        {problem}
      </Text>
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
  cover: { opacity: 0, pointerEvents: 'none' },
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
  label: { textAlign: 'center' },
  pressed: { opacity: 0.6 },
});
