import { useRouter } from 'expo-router';

import { TripForm } from '@/components/TripForm';
import type { TripFields } from '@/components/TripForm';
import { changeTrips } from '@/storage';
import { addTrip, newId, today } from '@/trips';

/** Make a new trip. Without dates, it becomes a Possible trip. */
export default function NewTripScreen() {
  const router = useRouter();

  function save(fields: TripFields) {
    const id = newId();
    void changeTrips((data) => addTrip(data, { id, ...fields }, today()));
    // Replaces the form, so going back leads to the list.
    router.replace(`/trip/${id}`);
  }

  return (
    <TripForm
      title="New trip"
      saveLabel="Add"
      start={{ name: '', startDate: null, endDate: null }}
      onSave={save}
    />
  );
}
