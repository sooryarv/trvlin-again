import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { Button } from '@/components/Button';
import { DateBoxes } from '@/components/DateBoxes';
import { PageTitle } from '@/components/PageTitle';
import { Screen } from '@/components/Screen';
import { changeTrips } from '@/storage';
import { MIN_TOUCH, spacing, text, useColors } from '@/theme';
import { addTrip, newId, today } from '@/trips';
import type { Dates } from '@/trips';

const NO_DATES: Dates = { startDate: null, endDate: null };

/** Make a new trip. Without dates, it becomes a Possible trip. */
export default function NewTripScreen() {
  const router = useRouter();
  const colors = useColors();
  const [name, setName] = useState('');
  const [dates, setDates] = useState(NO_DATES);
  const [problem, setProblem] = useState<string | null>(null);

  function save() {
    if (!name.trim()) return setProblem('Give the trip a name.');
    const id = newId();
    void changeTrips((data) => addTrip(data, { id, name: name.trim(), ...dates }, today()));
    // Replaces the form, so going back leads to the list.
    router.replace(`/trip/${id}`);
  }

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <Screen
      left={<Button label="Cancel" onPress={close} />}
      right={<Button label="Add" bold onPress={save} />}
    >
      <PageTitle>New trip</PageTitle>
      <View style={[styles.group, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <TextInput
          aria-label="Name"
          value={name}
          onChangeText={(next) => {
            setName(next);
            setProblem(null);
          }}
          onSubmitEditing={save}
          returnKeyType="done"
          placeholder="Name, like Lisbon"
          placeholderTextColor={colors.secondaryText}
          style={[text.body, styles.name, { color: colors.text }]}
        />
      </View>
      <DateBoxes dates={dates} onChange={setDates} onProblem={setProblem} />
      <Text
        role="status"
        style={[
          problem ? text.body : text.footnote,
          styles.note,
          { color: problem ? colors.accent : colors.secondaryText },
        ]}
      >
        {problem ?? (dates.startDate ? null : 'No dates yet? Leave them empty for now.')}
      </Text>
      {dates.startDate && <Button label="Remove dates" onPress={() => setDates(NO_DATES)} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: {
    marginVertical: spacing.m,
    paddingHorizontal: spacing.m,
    borderWidth: 1,
    borderRadius: 14,
  },
  name: { minHeight: MIN_TOUCH + spacing.xs },
  note: { minHeight: 22, marginTop: spacing.s, marginHorizontal: spacing.m },
});
