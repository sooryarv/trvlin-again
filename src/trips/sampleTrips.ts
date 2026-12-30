import { addDays } from './dates';
import { setDayNote } from './days';
import { newId } from './newId';
import { addStop } from './stops';
import { addTrip } from './trips';
import { NO_TRIPS } from './types';
import type { DateText, TripData } from './types';

/** A place is its name and location, or only a name. */
type Place = [name: string, latitude?: number, longitude?: number];
type Sample = {
  name: string;
  /** Days from today to the start. Null is a trip without dates. */
  starts: number | null;
  days: Place[][];
  /** What each day is about, starting with day 1. */
  notes?: string[];
  maybe?: Place[];
};

/** At least one trip for each group, whatever today's date is. */
const SAMPLES: Sample[] = [
  {
    name: 'Edinburgh',
    starts: -1,
    days: [
      [
        ['Edinburgh Castle', 55.9486, -3.1999],
        ['St Giles’ Cathedral', 55.9495, -3.1909],
        ['Dinner on Victoria Street'],
      ],
      [
        ['Arthur’s Seat', 55.9441, -3.1618],
        ['Palace of Holyroodhouse', 55.9527, -3.1723],
      ],
      [
        ['National Museum of Scotland', 55.9469, -3.1906],
        ['Calton Hill', 55.9553, -3.1826],
      ],
      [],
    ],
    notes: ['Old Town', 'Hill and palace', 'Museum and a view'],
    maybe: [['Dean Village', 55.952, -3.218]],
  },
  {
    name: 'Lisbon',
    starts: 40,
    days: [
      [
        ['Belém Tower', 38.6916, -9.216],
        ['Jerónimos Monastery', 38.6979, -9.2068],
        ['LX Factory', 38.7035, -9.1789],
      ],
      [['São Jorge Castle', 38.7139, -9.1335], ['Alfama', 38.7117, -9.13], ['Dinner with Ana']],
      [
        ['Gulbenkian Museum', 38.737, -9.1545],
        ['Eduardo VII Park', 38.7282, -9.1527],
        ['Time Out Market', 38.707, -9.1459],
      ],
      [],
    ],
    notes: ['Along the river', 'Old town', 'Museums and parks'],
    maybe: [
      ['Sintra', 38.7979, -9.3906],
      ['Oceanarium', 38.7635, -9.0937],
    ],
  },
  {
    name: 'Patagonia',
    starts: null,
    days: [],
    maybe: [
      ['Perito Moreno Glacier', -50.4967, -73.1377],
      ['Mount Fitz Roy', -49.2713, -73.0432],
      ['Torres del Paine', -50.9423, -73.4068],
    ],
  },
  {
    name: 'Kyoto',
    starts: -290,
    days: [
      [
        ['Fushimi Inari Shrine', 34.9671, 135.7727],
        ['Kiyomizu-dera', 34.9949, 135.785],
        ['Nishiki Market', 35.005, 135.7649],
      ],
      [
        ['Kinkaku-ji', 35.0394, 135.7292],
        ['Ryōan-ji', 35.0345, 135.7183],
        ['Arashiyama Bamboo Grove', 35.017, 135.6713],
      ],
      [
        ['Ginkaku-ji', 35.027, 135.7982],
        ['Philosopher’s Path', 35.024, 135.7947],
      ],
    ],
  },
  {
    name: 'Porto',
    starts: -5,
    days: [
      [
        ['Livraria Lello', 41.1469, -8.6148],
        ['Ribeira', 41.1406, -8.613],
        ['Dom Luís I Bridge', 41.14, -8.6094],
      ],
      [['Serralves', 41.1597, -8.6598]],
    ],
  },
];

/** A few made-up trips, to show what the app is like with some in it. */
export function sampleTrips(on: DateText): TripData {
  return SAMPLES.reduce((result, { name, starts, days, notes = [], maybe = [] }) => {
    const tripId = newId();
    const startDate = starts === null ? null : addDays(on, starts);
    const endDate = startDate && addDays(startDate, days.length - 1);
    const lists: [number | null, Place[]][] = [
      ...days.map((places, index): [number, Place[]] => [index + 1, places]),
      [null, maybe],
    ];
    // As if each was planned before it began, so the one that just ended gets its ticket moment.
    const trip = addTrip(result, { id: tripId, name, startDate, endDate }, startDate ?? on);
    return lists.reduce(
      (withPlaces, [day, places]) =>
        places.reduce(
          (sum, [placeName, latitude = null, longitude = null]) =>
            addStop(sum, { id: newId(), tripId, name: placeName, latitude, longitude, day }),
          withPlaces,
        ),
      notes.reduce((sum, note, index) => setDayNote(sum, tripId, index + 1, note), trip),
    );
  }, NO_TRIPS);
}
