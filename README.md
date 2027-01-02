# Trvlin Again

**A trip planner that feels like an expedition.** Put places on days, see them on a map, and
follow a dashed trail through your plan. It's made for the iPhone, runs in the browser and
needs no account.

**[Open the app](https://trvlin-again.vercel.app)** ·
[See the front page](https://trvlin-again.vercel.app/welcome) ·
[Plan and decisions](PLAN.md) ·
[Trip format](docs/trip-format.md)

<p align="center">
  <img src="docs/images/start.gif" width="300" alt="A button that says Start a trip unrolls into a blank ticket, with room for a name and dates, while a pixel globe closes in. The name Lisbon is typed on it, and the ticket flies to the list of trips.">
</p>

## The problem

Planning a trip is mostly admin: a list in one app, pins in another, dates in a third. It does
the job, but it never feels like the trip has already begun. The goal here is to make planning
part of the adventure, without decoration getting in the way of the plan.

Version 1 is done when someone new can plan a two-day trip on an iPhone without help, close
Safari, and find it still there.

## What it looks like

<p align="center">
  <picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/list-dark.png"><img src="docs/images/list-light.png" width="24%" alt="The list of trips: a pixel globe with a marker for each trip, a house for home and seven countries coloured in, and below it a travel pass for Edinburgh that says day 2 of 4."></picture>
  <picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/globe-dark.png"><img src="docs/images/globe-light.png" width="24%" alt="The big globe, close to Italy, which has a line around it. France and Italy are coloured in, and a card at the bottom says: Italy, you’ve been here."></picture>
  <picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/plan-dark.png"><img src="docs/images/plan-light.png" width="24%" alt="The plan for Lisbon: a card for each day with numbered places, and a small pixel map in the corner."></picture>
  <picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/map-dark.png"><img src="docs/images/map-light.png" width="24%" alt="The full map of day 1 in Lisbon: three numbered pins joined by a dashed trail, and the day's list at the bottom."></picture>
</p>

- **Your trips.** Each one is a travel pass, and its shape and colour say when it is. On the
  globe, a house marks home, and the countries you've been to are coloured in.
- **The big globe.** Tap the small one and it grows until it fills the screen. Turn it, pinch it,
  or tap a country to fly there.
- **One trip.** The plan comes first, and a small map helps from the corner.
- **The map.** The same day in full, with a list you can pull up.

## Design choices, and what they cost

**The plan is the hero, not the map.** You plan in a list. A small map follows the day you're
reading, and a tap opens it. *The cost:* the big map isn't the first thing you see.

**Pixel art only where you glance.** The globe and the small map look like an old adventure
game. Words, buttons and the full map stay smooth, because those you have to read. The small
map is the real map repainted as pixels, so it works for any city. *The cost:* a second map
look to take care of.

**One globe, from small to full screen.** The big globe is the small one growing, dot for dot,
so there's no cut. The app draws it itself, and works out every dot again for each picture.
*The cost:* up close the coasts are coarse, and there are no streets. That's what a trip's map
is for.

**You make something before it asks you anything.** Start a trip with one word, and it's yours.
Only then come two questions, once: where's home, and where have you been? The globe above them
turns to each answer. Home needs one, because the globe rests there between trips. A city is
enough, and the countries can be skipped. *The cost:* some people won't want to say.

**Apple decides how it behaves, the treasure map how it looks.** Text grows with your
setting, and light mode, dark mode, VoiceOver and Reduce Motion all work. If the two clash,
Apple wins. *The cost:* less room for decoration.

**Undo instead of "Are you sure?"** Changes happen right away and can be taken back until your
next tap. If a day disappears, its places move to a Maybe list and never get lost. *The cost:*
only the last change can be undone.

**Never colour alone.** A trip that's happening now is a red target, an upcoming one a teal
dot, a possible one a dashed ring and a past one an X. Countries you've been to have a line
around them, and the ones on your wishlist are dotted. One you'd go back to has both. You can
tell them all apart without seeing the colours.

## What changed after trying it on an iPhone

- **Search was turned away.** The first search service refused searches from this site. Hiding
  where they came from would have worked, but that's sneaking around someone's rules. So it
  now uses OpenStreetMap's own search. Only one folder of code had to change.
- **Swiping both ways felt odd.** A place showed the same two buttons in both directions. Now
  it only swipes left, like in Apple's apps.
- **Markers covered each other on the globe.** Trips that are close together now move apart.
- **The keyboard pushed the ticket off the screen.** Safari moves a page to show the field
  you're typing in, and it did that while the ticket was still on its way. It took two tries
  to fix, and a stand-in for Safari's keyboard to see it happen without a phone.

## The data

Everything is one small file with a version number, four lists and a short profile. Each list
is already a database table, and the profile is a table with one row per person.

```mermaid
erDiagram
    TRIPS ||--o{ STOPS : "has places"
    TRIPS ||--o{ DAYS : "has day notes"
    TRIPS {
        text id PK
        text name
        date startDate "empty for someday"
        date endDate "empty for someday"
        boolean ticketMomentPlayed
    }
    STOPS {
        text id PK
        text tripId FK
        text name
        number latitude "can be empty"
        number longitude "can be empty"
        integer day "empty means Maybe"
        integer position
    }
    PROFILE {
        text distances "km or miles, empty for the phone's own"
        text homeName "a city, never an address"
        number homeLatitude "can be empty"
        number homeLongitude "can be empty"
        boolean questionsAsked "true once the two questions are done"
    }
    COUNTRIES {
        text code PK "like PT"
        text list PK "visited or wishlist, and both if you'd go back"
        text lastVisit "a month or only a year, can be empty"
    }
    DAYS {
        text tripId FK
        integer day
        text note
    }
```

- **Days are numbers, not dates.** Move a trip by a week and one row changes, not every place.
- **What can be worked out is never saved.** Now, Upcoming, Possible and Past come from the
  dates, so they can't go out of date. Distances are worked out in kilometres, and only turned
  into miles to show them.
- **It only knows what it needs.** Home is a city, and searching for it never finds an address.
- **IDs are made on the phone.** They work offline, and two phones never make the same one.
- **Old files keep opening.** A new version of the format comes with the code that upgrades
  the one before it.
- **It never guesses.** A file it can't read is refused with a reason and left untouched,
  because a wrong guess could quietly ruin a trip.

The same format is used for saving and for backup files, and it has a page of its own, so any
other program could read it. *The cost of saving on the phone:* trips stay on one device, and
Safari may clear them if you don't come back for a while. Settings says so, right above the
backup buttons.

## How it's built

Expo and React Native for the web, TypeScript, and MapLibre with free OpenFreeMap maps, hosted
on Vercel. There's no server, no key and no paid service.

- **Everything that could be swapped has its own folder.** Only `src/map/` knows the map
  library, only `src/storage/` knows how trips are saved, and only `src/search/` knows the
  search service. A lint rule stops the rest of the app from going around them.
- **The rules for trips stand alone.** `src/trips/` holds plain, tested functions that know
  nothing about screens or saving.
- **The plan never waits for the map.** The map is about half of all the code, so it loads
  after your list is there.
- **It opens without a connection.** The phone keeps a copy of the app, about 3 MB.
- **Every change is checked.** Types, lint and more than 600 tests run on each pull request,
  as the website and as an iPhone app. Each one also gets its own preview to try on a phone.

I decided what to build and how it should feel, and tested it on my iPhone. Claude Code
wrote the code. Each [pull request](https://github.com/sooryarv/trvlin-again/pulls?q=is%3Apr)
says what changed, why, and what we gave up.

## What's next

A test with someone who has never seen the app: they plan two days somewhere, and nobody helps.
Whatever makes them hesitate gets fixed first. Version 2 has begun with settings, a home base
and the countries you've been to, and the [plan](PLAN.md#6-version-2-make-it-yours) shows how
far it is. What comes after that isn't public yet, but I'm happy to talk about it.

## Run it yourself

```sh
npm install
npm start   # opens the app
npm test    # runs the tests
```

## Credits

Maps by [OpenFreeMap](https://openfreemap.org), © [OpenMapTiles](https://openmaptiles.org), with
data from [OpenStreetMap](https://www.openstreetmap.org/copyright). Search by
[Nominatim](https://nominatim.org). The globe's coastlines and borders are from
[Natural Earth](https://www.naturalearthdata.com). The artwork is drawn for this app.

## Copyright

© 2026 sooryarv. All rights reserved. You're welcome to read the code and try the app. Please
ask before you copy or reuse any of it. The libraries, maps and map data keep their own licences.
