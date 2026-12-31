import { StyleSheet, View } from 'react-native';

import { withStart } from '@/trips';
import type { Dates } from '@/trips';

import { DateField } from './DateField';

type Props = {
  dates: Dates;
  onChange: (dates: Dates) => void;
  /** Says what's wrong with a date, or null once it's fine again. */
  onProblem: (problem: string | null) => void;
  isOnTicket?: boolean;
};

/** When a trip starts and ends: two boxes that each open a calendar. */
export function DateBoxes({ dates, onChange, onProblem, isOnTicket = false }: Props) {
  const { startDate, endDate } = dates;

  function change(next: Dates) {
    onProblem(null);
    onChange(next);
  }

  return (
    <View style={[styles.boxes, isOnTicket && styles.onTicket]}>
      <DateField
        label="Starts"
        value={startDate}
        isOnTicket={isOnTicket}
        onChange={(date) => change(withStart(dates, date))}
      />
      <DateField
        label="Ends"
        value={endDate}
        min={startDate}
        isOnTicket={isOnTicket}
        // Choosing an end first is fine too: the trip is that one day until you add a start.
        onChange={(date) =>
          change(date ? { startDate: startDate ?? date, endDate: date } : withStart(dates, null))
        }
        onTooEarly={() => onProblem('A trip can’t end before it starts.')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // With large text, they go below each other.
  boxes: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  onTicket: { columnGap: 14, marginTop: 10 },
});
