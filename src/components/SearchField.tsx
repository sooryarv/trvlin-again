import { useState } from 'react';
import type { ComponentRef, Ref } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import type { TextStyle } from 'react-native';

import { MIN_TOUCH, spacing, text, useColors } from '@/theme';

import { SearchIcon } from './icons';

type Props = {
  /** What it's for. The empty field shows it, and VoiceOver says it. */
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Leave this out if it finds things while someone types. */
  onSubmit?: () => void;
  onFocus?: () => void;
  onBlur?: () => void;
  autoFocus?: boolean;
  /** Chooses all the words when you tap the field, so typing replaces them. */
  selectTextOnFocus?: boolean;
  ref?: Ref<ComponentRef<typeof TextInput>>;
};

/** A field with a magnifying glass. */
export function SearchField({
  label,
  value,
  onChange,
  onSubmit,
  onFocus,
  onBlur,
  autoFocus,
  selectTextOnFocus,
  ref,
}: Props) {
  const colors = useColors();
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View
      style={[
        styles.field,
        { backgroundColor: colors.card, borderColor: isFocused ? colors.accent : colors.line },
      ]}
    >
      <SearchIcon color={colors.secondaryText} />
      <TextInput
        ref={ref}
        aria-label={label}
        placeholder={label}
        placeholderTextColor={colors.secondaryText}
        value={value}
        onChangeText={onChange}
        onSubmitEditing={onSubmit}
        onFocus={() => {
          setIsFocused(true);
          onFocus?.();
        }}
        onBlur={() => {
          setIsFocused(false);
          onBlur?.();
        }}
        enterKeyHint={onSubmit ? 'search' : 'done'}
        autoComplete="off"
        autoCorrect={false}
        maxLength={120}
        autoFocus={autoFocus}
        selectTextOnFocus={selectTextOnFocus}
        style={[text.body, styles.words, { color: colors.text }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.s,
    paddingLeft: spacing.m,
    borderWidth: 1.5,
    borderRadius: 14,
    // Lifts it off the days, which are the same colour.
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.14)',
  },
  words: {
    flex: 1,
    // Lets it get narrower than the browser would like, to make room for a button beside it.
    minWidth: 0,
    minHeight: MIN_TOUCH,
    paddingRight: spacing.m,
    // Only the website knows this style. The whole field shows that it's chosen already.
    ...({ outlineStyle: 'none' } as object as TextStyle),
  },
});
