# Trip format, version 4

One shape for everything that reads or writes trips: the app, backup files and any
other program. It's JSON with a version number, a profile and four lists. Each list has
the shape of a database table, and the profile that of a table with one row per person.

See [`example.json`](../src/trips/example.json) for a small, complete file: a trip with
dates, an idea without them, a place with a location, one that's only a name, a day
with a note, a home, and countries on each list and on both.

## Profile
What's about you, and not about one of your trips.

| Field | Type | Meaning |
|---|---|---|
| `distances` | `km` or `miles`, or null | What distances are shown in. Null until you choose, and then the app goes by the phone's region |
| `home` | an object, or null | The city you live in, with a `name`, `latitude` and `longitude`. Never an address. Null until you choose |
| `questionsAsked` | true or false | Whether you've answered or skipped the two questions that come after your first trip. A file may leave it out, and then it's false |

## Countries
Only countries you've put on a list have a row, in the order you added them.

| Field | Type | Meaning |
|---|---|---|
| `code` | text | Two capital letters, like `PT` ([ISO 3166-1](https://www.iso.org/iso-3166-country-codes.html)). One row per list at most. A code the app doesn't know is kept, and not counted or shown |
| `list` | `visited` or `wishlist` | You've been there, or you'd like to go. A country you'd go back to has a row for each |
| `lastVisit` | text or empty | When you were last there: `YYYY-MM`, or only `YYYY` if you don't know the month. Always empty on the wishlist. A file may leave it out |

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
- **Locations are the only thing distances come from.** They're worked out in kilometres and
  turned into miles to show them. No distance is ever saved.
- **A backup never changes what you chose.** Opening one only fills in what's still empty
  in your profile. It adds its countries to yours, and if one of the two says you've been
  somewhere, you have. Its wishes only count for countries you haven't listed at all,
  because you may have been there since.
- **A trip doesn't say which country it's in,** and the countries don't say which trip they
  came from. You choose them yourself, and `lastVisit` is for trips that were never in here.
- **Days are numbers, not dates.** Moving a trip by a week doesn't touch its places.
- **No place is lost.** If its day disappears, it goes to the end of Maybe.
- **Notes stay with their day number.** If the trip gets shorter, the note is kept out of
  sight, and it's back when the trip has that day again.
- **Now, Upcoming, Possible and Past aren't saved.** They come from the dates.
- **A new order only changes `position`.** Nothing else about a place moves.
- **Positions may have gaps when a file comes in.** The app sorts by `position`,
  then numbers each day from 0 again.
- **Anything else that's wrong is refused, with a reason.** The app never guesses,
  never saves over data it couldn't read, and never saves data it couldn't open again.
- Fields that aren't listed here are ignored.

## Versions
| Version | What changed | Opening an older file |
|---|---|---|
| 4 | `questionsAsked` in the profile | Someone who already has trips isn't asked. Nothing else changes |
| 3 | The `profile` and the `countries` list | Nothing is chosen yet. Nothing else changes |
| 2 | The `days` list | It starts without notes. Nothing else changes |
| 1 | The first one | |

## Changing the format
1. Add one to the version number.
2. Teach `src/trips/readTripData.ts` to upgrade the version before it.
3. Test that a file from the version before it still opens.
4. Update this page and the example. A test opens the example, so it can't go out
   of date.

An older app that meets a newer version leaves the data alone and says so.
