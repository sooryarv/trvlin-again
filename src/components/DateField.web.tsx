import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';

import { isDate } from '@/trips';

import type { DateFieldProps } from './dateFieldProps';
import { dayMonth, weekday } from './dateRange';
import { PickBox } from './PickBox';
import { useToday } from './useToday';

/** Keys that change a date without opening the calendar. */
const TYPING = /^(\d|Arrow(Up|Down|Left|Right)|Backspace|Delete)$/;

/** A box with a date. It opens the browser's own calendar, so an iPhone shows the one people know. */
export function DateField({
  label,
  value,
  min,
  isOnTicket = false,
  onChange,
  onTooEarly,
}: DateFieldProps) {
  const today = useToday();
  const field = useRef<HTMLInputElement>(null);
  const [isTyping, setIsTyping] = useState(false);
  // The year only needs saying when it isn't this one.
  const year = value && value.slice(0, 4) !== today.slice(0, 4) ? ` ${value.slice(0, 4)}` : '';
  const words = isOnTicket ? dayMonth : weekday;

  // The browser holds the date, and only hears from us when it's another one. That way an open
  // calendar or a half-typed date is left alone.
  useEffect(() => {
    if (field.current && field.current.value !== (value ?? '')) field.current.value = value ?? '';
  }, [value]);

  function pick({ target }: ChangeEvent<HTMLInputElement>) {
    const { value: date, validity } = target;
    // A half-typed date is empty too, but only clearing it means "no date".
    if (!date) return validity.badInput ? undefined : onChange(null);
    // On its way to 2027, a typed year is 2, 20 and 202 first.
    if (!isDate(date) || date < '1000') return;
    if (min && date < min) return onTooEarly?.();
    onChange(date);
  }

  return (
    <PickBox
      label={label + year}
      words={value ? words(value) : 'Add date'}
      isEmpty={!value}
      isLine={isOnTicket}
    >
      {(style) => (
        <input
          ref={field}
          type="date"
          aria-label={label}
          defaultValue={value ?? ''}
          min={min ?? undefined}
          data-typing={isTyping || undefined}
          onChange={pick}
          onKeyDown={({ key }) => TYPING.test(key) && setIsTyping(true)}
          onBlur={({ target }) => {
            setIsTyping(false);
            // A date that made no sense goes back to the one it was.
            target.value = value ?? '';
          }}
          style={style}
        />
      )}
    </PickBox>
  );
}
