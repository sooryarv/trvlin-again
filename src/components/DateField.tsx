import { StyleSheet, Text, TextInput, View } from 'react-native';

import { MIN_TOUCH, spacing, text, useColors } from '@/theme';
import { isDate } from '@/trips';

import type { DateFieldProps } from './dateFieldProps';

/**
 * The phone app will use Apple's own date picker here, which needs a library we
 * haven't added yet. The website uses `DateField.web.tsx`.
 */
export function DateField({ label, value, min, onChange, onTooEarly }: DateFieldProps) {
  const colors = useColors();

  function save(typed: string) {
    const date = isDate(typed) ? typed : null;
    if (date && min && date < min) return onTooEarly?.();
    onChange(date);
  }

  return (
    <View style={[styles.box, { borderColor: colors.line, backgroundColor: colors.card }]}>
      <Text style={[text.footnote, { color: colors.secondaryText }]}>{label}</Text>
      <TextInput
        key={value}
        aria-label={label}
        defaultValue={value ?? ''}
        placeholder="YYYY-MM-DD"
        placeholderTextColor={colors.secondaryText}
        onEndEditing={({ nativeEvent }) => save(nativeEvent.text)}
        style={[text.body, { minHeight: MIN_TOUCH, color: colors.text }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flex: 1, paddingHorizontal: spacing.m, borderWidth: 1, borderRadius: 12 },
});
