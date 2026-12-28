import { useRouter } from 'expo-router';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { MIN_TOUCH, spacing, text, useColors } from '@/theme';
import { withStart } from '@/trips';
import type { Trip } from '@/trips';

import { Button } from './Button';
import { DateField } from './DateField';
import { Screen } from './Screen';

export type TripFields = Pick<Trip, 'name' | 'startDate' | 'endDate'>;

type Props = {
  title: string;
  saveLabel: string;
  start: TripFields;
  onSave: (fields: TripFields) => void;
  /** Something to know before saving, based on what's in the form right now. */
  warning?: (fields: TripFields) => string | null;
  children?: ReactNode;
};

/** The name and dates of a trip, for making a new one or changing an old one. */
export function TripForm({ title, saveLabel, start, onSave, warning, children }: Props) {
  const router = useRouter();
  const colors = useColors();
  const [fields, setFields] = useState(start);
  const [problem, setProblem] = useState<string | null>(null);
  const { name, startDate, endDate } = fields;

  function change(changes: Partial<TripFields>) {
    setFields({ ...fields, ...changes });
    setProblem(null);
  }

  function save() {
    if (!name.trim()) return setProblem('Give the trip a name.');
    if (startDate && endDate && endDate < startDate) {
      return setProblem('The trip ends before it starts.');
    }
    onSave({ ...fields, name: name.trim() });
  }

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const group = [styles.group, { backgroundColor: colors.card, borderColor: colors.line }];

  return (
    <Screen
      left={<Button label="Cancel" onPress={close} />}
      right={<Button label={saveLabel} bold onPress={save} />}
    >
      <Text role="heading" aria-level={1} style={[text.largeTitle, { color: colors.text }]}>
        {title}
      </Text>

      <View style={group}>
        <TextInput
          aria-label="Name"
          value={name}
          onChangeText={(value) => change({ name: value })}
          onSubmitEditing={save}
          returnKeyType="done"
          placeholder="Name, like Lisbon"
          placeholderTextColor={colors.secondaryText}
          style={[text.body, styles.name, { color: colors.text }]}
        />
      </View>

      <View style={group}>
        <DateRow
          label="Starts"
          value={startDate}
          onChange={(date) => change(withStart(fields, date))}
        />
        <View style={[styles.divider, { backgroundColor: colors.line }]} />
        <DateRow
          label="Ends"
          value={endDate}
          // Choosing an end first is fine too: the trip is that one day until you add a start.
          onChange={(date) =>
            change(date ? { startDate: startDate ?? date, endDate: date } : withStart(fields, null))
          }
        />
      </View>

      <Text role="status" style={[text.footnote, styles.note, { color: colors.secondaryText }]}>
        {problem ? (
          <Text style={[text.body, { color: colors.accent }]}>{problem}</Text>
        ) : (
          (warning?.(fields) ?? (startDate ? null : 'No dates yet? Leave them empty for now.'))
        )}
      </Text>
      {startDate && (
        <Button label="Remove dates" onPress={() => change({ startDate: null, endDate: null })} />
      )}
      {children}
    </Screen>
  );
}

type RowProps = {
  label: string;
  value: string | null;
  onChange: (value: string | null) => void;
};

function DateRow(props: RowProps) {
  const colors = useColors();

  return (
    <View style={styles.row}>
      <Text aria-hidden style={[text.body, { color: colors.text }]}>
        {props.label}
      </Text>
      <DateField {...props} />
    </View>
  );
}

const styles = StyleSheet.create({
  group: { marginTop: spacing.m, paddingHorizontal: spacing.m, borderWidth: 1, borderRadius: 14 },
  name: { minHeight: MIN_TOUCH + spacing.xs },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: spacing.m,
    minHeight: MIN_TOUCH + spacing.xs,
  },
  divider: { height: 1 },
  note: { minHeight: 22, marginTop: spacing.s, marginHorizontal: spacing.m },
});
