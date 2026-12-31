import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { spacing, text, useColors } from '@/theme';

import type { MonthFieldProps } from './monthFieldProps';
import { PickBox } from './PickBox';

const MONTHS = Array.from({ length: 12 }, (_, index) => ({
  value: String(index + 1).padStart(2, '0'),
  name: new Date(2000, index).toLocaleString('en', { month: 'long' }),
}));
/** How far back the years go. */
const YEARS = 100;

/** A month and a year, each with the browser's own list. A year is enough by itself. */
export function MonthField({ value, onChange, today }: MonthFieldProps) {
  const colors = useColors();
  /** A month chosen before its year. Alone it says too little to save. */
  const [early, setEarly] = useState('');
  const [year = '', savedMonth = ''] = value?.split('-') ?? [];
  const month = year ? savedMonth : early;
  const [thisYear, thisMonth] = today.split('-');
  const years = Array.from({ length: YEARS }, (_, index) => String(Number(thisYear) - index));
  // A file from another program may go back further.
  if (year && !years.includes(year)) years.push(year);

  function pickMonth(next: string) {
    if (!year) return setEarly(next);
    onChange(next ? `${year}-${next}` : year);
  }

  function pickYear(next: string) {
    setEarly(next ? '' : month);
    // Nobody has been anywhere next month.
    const isAhead = next === thisYear && month > thisMonth;
    onChange(next ? (month && !isAhead ? `${next}-${month}` : next) : null);
  }

  return (
    <View>
      <View style={styles.boxes}>
        <PickBox
          label="Month"
          words={MONTHS.find((one) => one.value === month)?.name ?? 'Add month'}
          isEmpty={!month}
        >
          {(style) => (
            <select
              aria-label="Month"
              value={month}
              onChange={({ target }) => pickMonth(target.value)}
              style={style}
            >
              <option value="">No month</option>
              {MONTHS.map((one) => (
                <option
                  key={one.value}
                  value={one.value}
                  disabled={year === thisYear && one.value > thisMonth}
                >
                  {one.name}
                </option>
              ))}
            </select>
          )}
        </PickBox>
        <PickBox label="Year" words={year || 'Add year'} isEmpty={!year}>
          {(style) => (
            <select
              aria-label="Year"
              value={year}
              onChange={({ target }) => pickYear(target.value)}
              style={style}
            >
              <option value="">No year</option>
              {years.map((one) => (
                <option key={one}>{one}</option>
              ))}
            </select>
          )}
        </PickBox>
      </View>
      <Text role="status" style={[text.footnote, { color: colors.secondaryText }]}>
        {!year && early !== '' && 'Add the year too, and it’s saved.'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  // With large text, they go below each other.
  boxes: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s },
});
