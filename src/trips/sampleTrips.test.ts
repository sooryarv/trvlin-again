import { groupTrips } from './dates';
import { readTripData, writeTripData } from './readTripData';
import { sampleTrips } from './sampleTrips';

test.each(['2027-01-01', '2028-02-29'])('there is a sample for every group on %s', (on) => {
  const data = sampleTrips(on);
  expect(groupTrips(data.trips, on).map(({ group }) => group)).toEqual([
    'now',
    'upcoming',
    'possible',
    'past',
  ]);
  // Opening a file tidies it, so this shows the samples were already right.
  expect(readTripData(writeTripData(data))).toEqual(data);
});
