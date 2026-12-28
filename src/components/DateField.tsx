import { TextInput } from 'react-native';

import { MIN_TOUCH, text, useColors } from '@/theme';
import { isDate } from '@/trips';

import type { DateFieldProps } from './dateFieldProps';

/**
 * The phone app will use Apple's own date picker here, which needs a library we
 * haven't added yet. The website uses `DateField.web.tsx`.
 */
export function DateField({ label, value, onChange }: DateFieldProps) {
  const colors = useColors();

  return (
    <TextInput
      key={value}
      aria-label={label}
      defaultValue={value ?? ''}
      placeholder="YYYY-MM-DD"
      placeholderTextColor={colors.secondaryText}
      onEndEditing={({ nativeEvent }) =>
        onChange(isDate(nativeEvent.text) ? nativeEvent.text : null)
      }
      style={[text.body, { minHeight: MIN_TOUCH, color: colors.accent }]}
    />
  );
}
