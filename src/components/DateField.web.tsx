import './dateField.css';

import { useState } from 'react';
import type { CSSProperties } from 'react';

import { MIN_TOUCH, text, useColors } from '@/theme';
import { isDate } from '@/trips';

import type { DateFieldProps } from './dateFieldProps';

/** The browser's own date picker, so an iPhone shows the one people know. */
export function DateField({ label, value, onChange }: DateFieldProps) {
  const colors = useColors();
  const [isFocused, setIsFocused] = useState(false);
  // An iPhone shows nothing at all in an empty date field, so we say what it's for.
  const showHint = !value && !isFocused;
  const size = text.body as CSSProperties;

  return (
    <span className="date-field">
      <input
        type="date"
        aria-label={label}
        value={value ?? ''}
        onChange={({ target }) => {
          // A half-typed date is empty too, but only clearing it means "no date".
          if (isDate(target.value)) onChange(target.value);
          else if (!target.validity.badInput) onChange(null);
        }}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        style={{ ...size, minHeight: MIN_TOUCH, color: showHint ? 'transparent' : colors.accent }}
      />
      {showHint && (
        <span aria-hidden style={{ ...size, color: colors.accent }}>
          Add date
        </span>
      )}
    </span>
  );
}
