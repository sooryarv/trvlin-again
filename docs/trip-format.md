# Trip format, version 2

One shape for everything that reads or writes trips: the app, backup files, the
Python route optimizer and, later, the database. It's JSON with a version number
and three lists. Each list is already a database table.

See [`example.json`](../src/trips/example.json) for a small, complete file: a trip with
dates, an idea without them, a place with a location, one that's only a name, and a
day with a note.

## Trips
| Field | Type | Meaning |
|---|---|---|
| `id` | text | Unique, and made on the device |
| `name` | text | Never empty |
| `startDate`, `endDate` | `YYYY-MM-DD`, or null | Both set, or both null for a trip without dates. The end can't be before the start |
| `ticketMomentPlayed` | true or false | Whether the end-of-trip animation has played. Also true for a trip that was already over when it was added |

## Stops
| Field | Type | Meaning |
|---|---|---|
| `id` | text | Unique, and made on the device |
| `tripId` | text | The `id` of a trip in the same file |
| `name` | text | Never empty |
| `latitude`, `longitude` | numbers, or null | Both set, or both null for a place that's only a name |
| `day` | whole number from 1, or null | Day 1 is the start date. Null means Maybe |
| `position` | whole number from 0 | The order within that day. Maybe has its own order |

## Days
Only days with a note have a row, so a trip without notes has none.

| Field | Type | Meaning |
|---|---|---|
| `tripId` | text | The `id` of a trip in the same file |
| `day` | whole number from 1 | Counted like a stop's `day`. One row per day at most |
| `note` | text | What the day is about, like "Beach day". Never empty. The app stops at 30 characters, and longer notes from elsewhere still open |

## Rules
- **Days are numbers, not dates.** Moving a trip by a week doesn't touch its places.
- **No place is lost.** If its day disappears, it goes to the end of Maybe.
- **Notes stay with their day number.** If the trip gets shorter, the note is kept out of
  sight, and it's back when the trip has that day again.
- **Now, Upcoming, Possible and Past aren't saved.** They come from the dates.
- **The optimizer only changes `position`,** and skips places without a location.
- **Positions may have gaps when a file comes in.** The app sorts by `position`,
  then numbers each day from 0 again.
- **Anything else that's wrong is refused, with a reason.** The app never guesses,
  never saves over data it couldn't read, and never saves data it couldn't open again.
- Fields that aren't listed here are ignored.

## Versions
| Version | What changed | Opening an older file |
|---|---|---|
| 2 | The `days` list | It starts without notes. Nothing else changes |
| 1 | The first one | |

## Changing the format
1. Add one to the version number.
2. Teach `src/trips/readTripData.ts` to upgrade the version before it.
3. Test that a file from the version before it still opens.
4. Update this page and the example. A test opens the example, so it can't go out
   of date.

An older app that meets a newer version leaves the data alone and says so.
