import { useLocalSearchParams, useRouter } from 'expo-router';

import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { count } from '@/components/dateRange';
import { TrashIcon } from '@/components/icons';
import { NoTrip } from '@/components/NoTrip';
import { TripForm } from '@/components/TripForm';
import type { TripFields } from '@/components/TripForm';
import { changeTrips, useTrips } from '@/storage';
import { spacing } from '@/theme';
import { deleteTrip, editTrip, leftOverStops, today } from '@/trips';

/** Change a trip's name or dates, or delete it. */
export default function EditTripScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data } = useTrips();
  const trip = data.trips.find((other) => other.id === id);
  if (!trip) return <NoTrip />;

  /** Places that would lose their day, like "2 places". Null when there are none. */
  function losingTheirDay(fields: TripFields) {
    const { length } = leftOverStops(data, id, fields);
    return length ? count(length, 'place') : null;
  }

  function save(fields: TripFields) {
    const moved = losingTheirDay(fields);
    void changeTrips(
      (latest) => editTrip(latest, id, fields, today()),
      moved && `${moved} moved to Maybe`,
    );
    router.dismissTo(`/trip/${id}`);
  }

  function remove() {
    void changeTrips((latest) => deleteTrip(latest, id), `${trip!.name} deleted`);
    router.dismissTo('/');
  }

  return (
    <TripForm
      title="Edit trip"
      saveLabel="Save"
      start={{ name: trip.name, startDate: trip.startDate, endDate: trip.endDate }}
      onSave={save}
      warning={(fields) => {
        const moving = losingTheirDay(fields);
        return moving && `${moving} will move to Maybe.`;
      }}
    >
      {/* On its own and with a trash can, so nobody takes it for "Remove dates". */}
      <View style={styles.apart}>
        <Button label="Delete trip" icon={TrashIcon} onPress={remove} />
      </View>
    </TripForm>
  );
}

const styles = StyleSheet.create({ apart: { marginTop: spacing.xl } });
