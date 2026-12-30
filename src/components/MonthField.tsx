import { TextInput } from 'react-native';

import { MIN_TOUCH, text, useColors } from '@/theme';
import { isMonth } from '@/trips';

import type { MonthFieldProps } from './monthFieldProps';

/** The phone app will use Apple's own picker here. The website uses `MonthField.web.tsx`. */
export function MonthField({ value, onChange }: MonthFieldProps) {
  const colors = useColors();

  return (
    <TextInput
      key={value}
      aria-label="Month and year"
      defaultValue={value ?? ''}
      placeholder="YYYY-MM"
      placeholderTextColor={colors.secondaryText}
      onEndEditing={({ nativeEvent }) =>
        onChange(isMonth(nativeEvent.text) ? nativeEvent.text : null)
      }
      style={[text.body, { minHeight: MIN_TOUCH, color: colors.accent }]}
    />
  );
}
