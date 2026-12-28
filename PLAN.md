# Plan

**Version 1:** create a trip with dates, add places to each day, reorder them,
and see them on a map. Saved on the device. No login, no paid APIs.

**What it should show**
- *Product and design:* a clear problem, small scope, familiar iPhone behaviour,
  and choices we can defend.
- *Data and back-end:* a clean data model, a measurable baseline, and parts that
  can be swapped without rewriting the app.

Each checkbox is one small pull request with its own preview link.

## 0. Setup (in the browser, no code)
- [x] Make this repo public. Vercel's free plan won't deploy a private repo
      when someone other than the account owner writes the commits.
- [x] Sign in to Vercel with GitHub and import this repo.
- [x] Sign in to Vercel once in Safari on the iPhone. Previews are private to
      the account by default.

## 1. Blank app, live
- [x] Expo app with one screen showing the name, plus `vercel.json`.
      *Check: the preview opens on the iPhone, and refreshing an inner page works.*
- [x] Automatic type, lint and test checks on every PR.

## 2. Map test (the riskiest part, so it goes early)
- [x] Full-screen map using free tiles.
      *Check: smooth pinch and pan, and map credit visible.*
- [x] Three fixed pins, a dashed trail, and tap-to-get-a-location.
      *Check: pins stay put while zooming.*

**Decided:** MapLibre 6 works with Expo's bundler, so we don't need version 5. It
needs one extra file, which is copied into `public/` on every install.

## 3. Trips
- [x] Colours (light and dark), type and spacing, shown on one sample trip card.
      *Check: readable in both modes and with larger text turned on.*
- [ ] Parchment map style, plus a night version, with an X on the day's last stop.
      *Check: it matches the trip card, and street names are still easy to read.*
- [ ] Trip format, written up in `docs/trip-format.md`, and its rules as plain
      functions with tests.
- [ ] Storage: one interface and an on-device version.
- [ ] Trip list and "new trip" form with dates.
- [ ] Edit and delete a trip. Shortening it moves leftover places to Ideas.
- [ ] "Load sample trip" button (each preview link starts empty). The same trips
      later become test data for the optimizer.

## 4. Trip screen
- [ ] Full map with a pull-up sheet: three resting heights and a grabber you can
      drag or tap, as in Apple's sheet guidance. Only the grabber area drags it.
- [ ] Day tabs, with Ideas first.
- [ ] Add a place by tapping the map and naming it.
- [ ] Add a place by searching.
- [ ] Numbered pins and a dashed trail for the chosen day.
- [ ] Trail length for the day, updating as you reorder.
- [ ] Move a place to another day or to Ideas; remove it with undo.
- [ ] Reorder with up/down buttons.
- [ ] Reorder by dragging.
      *Check: the list, sheet and map never fight over one finger.*

## 5. Make it feel like an expedition
- [ ] Boarding-pass trip cards.
- [ ] Animated welcome: something small, like a plane, circles the globe a couple
      of times and leaves a dashed trail, then the view flies down into the home
      screen. It plays on the first visit, a tap skips it, and Reduce Motion gets
      a simple fade.
      *Check: no jump or flash as the globe becomes the home screen.*
- [ ] Clear empty, offline and "search is down" messages.
- [ ] Apple design review: check every screen against the HIG, including
      VoiceOver, larger text, contrast and Reduce Motion.
- [ ] Home Screen icon, plus export and import of trips as a backup file.
- [ ] README as a short case study: the problem, design choices and screenshots,
      then the data model and what comes next.

**Version 1 is done when** someone new can plan a two-day trip on an iPhone
without help, close Safari, and find it still there.

## The data, in one picture
    Trip   id, name, start date, end date
    Stop   id, trip id, name, latitude, longitude,
           day number (empty = Ideas), position in that day

- Stops store "day 2", not "13 May". Moving the whole trip by a week keeps the plan.
- These are already two database tables, so Supabase can use the same shape.
- An optimizer only has to change "position". It never touches anything else.

## Decisions
| Choice | Why | What we give up |
|---|---|---|
| Expo, web first | One codebase; a link is the fastest way to test and share | Some web polish takes extra work |
| Static site on Vercel | No server to run; every PR gets a link | No server features until accounts arrive |
| MapLibre + OpenFreeMap | Free, open, no key, and we can restyle it | No uptime promise |
| North always stays up | Nobody gets lost, and no compass button is needed | You can't rotate or tilt the map |
| Photon search + map tap | Free, no key; tapping still works if search is down | Light use only; replace it if the app grows |
| Save on the device | No login, instant, private | One device only; Safari may clear a site's data after 7 days of Safari use without a visit |
| Storage behind an interface | Supabase can replace it in one folder | A little more code up front |
| One documented trip format | App, backups, database and Python all agree | Changes need a version number and an upgrade step |
| IDs made on the device | Trips made offline can sync later without clashing | IDs are long and unreadable |
| Straight-line trail length | Free, instant, and a fair "before" number for the optimizer | Not real walking distance |
| Automatic checks on every PR | Mistakes and broken folder rules show up before merging, with no computer needed | A short wait on each PR, and more tools to keep updated |
| Fixed dates + Ideas list | Matches how people plan: "maybe" comes before "Tuesday" | One extra concept to teach |
| Welcome uses our own map as the globe | It zooms into the real map with no cut, needs no new library, and hides loading time | Less freedom than a custom animation, and it waits for the map to load |
| Colours named by job ("text", "accent"), with a contrast test | Light and dark share one set, and a change can't quietly become unreadable | Any new pair of colours has to be added to the test |
| Titles in the phone's own serif font | A hint of a travel journal, with nothing to download | Looks slightly different on each kind of phone |
| Pull-up sheet | The map stays the hero; iPhone users already know it | Hardest interaction in version 1 |
| Apple's guidelines first, theme second | Feels familiar straight away, and carries over to the app | Less room for decoration; may feel a little foreign on Android |
| Real Apple controls only in the later app | Imitations on the web look slightly off and age badly | The web version looks simpler than the app will |
| Buttons before dragging | Works for everyone, and is a safety net | Two ways to do one thing |

The dashed trail is a straight line between stops, not walking directions.

## Later, not now
1. Python route optimizer: a small API that suggests a better order for a day.
   Try every order on short days (the exact answer) and a faster shortcut on long
   ones, then report distance saved, speed, and how close the shortcut gets.
   In the app it's a suggestion you can accept or undo, never automatic.
2. Supabase accounts: a Postgres database where each person can only read their
   own trips, then sync, then planning with friends
3. Places visited: collected boarding passes and visa stamps (illustrated, never
   scans of real documents, which hold personal data)
4. XP and badges
5. Budget tracking
6. iPhone app, with native tab bar, sheets and maps
