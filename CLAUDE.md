# Trvlin Again

A mobile-first travel planner that makes trips feel like an expedition.
Web first, built with Expo so it can become a phone app later.
It should show two things: product and design thinking, and data and back-end
thinking. PLAN.md has the checklist. Work on one task at a time.

## How we work
- One small task = one branch = one pull request with a Vercel preview link.
- Every PR says, in plain words: what changed, why this way, what we gave up,
  and what to check on an iPhone. If it touches data, explain that choice too.
- Testing happens on an iPhone through preview links. Never ask for a step
  that needs a computer terminal.
- Tick the task in PLAN.md in the same PR. Add big choices to its Decisions table.
- Ask before adding a dependency, a paid service, or anything that isn't in PLAN.md.
- This project is public, and ideas we haven't started on are private. Keep them out of
  files, commits and pull requests. The owner has them on a private page.

## Stack
- Latest stable Expo SDK (58 at the start), Expo Router, TypeScript in strict mode
- MapLibre with OpenFreeMap tiles; Nominatim for place search. No API keys.
- Hosted on Vercel as a static site
- Read the docs for the installed Expo version before using an Expo API.

## Where things live
- `src/app/`      screens only
- `src/components/`  pieces that screens share, like the trip card
- `src/trips/`    trip format and rules (add, move, reorder, trail length);
                  plain functions, tested, no screen or storage code
- `src/storage/`  saving and loading; the only place that knows how data is stored
- `src/map/`      the map; the only place that imports MapLibre
- `src/globe/`    the pixel globe, drawn by us on a canvas. `createPainter` draws all of them:
                  on the front page, on the trip list, and the big one that fills the screen
- `src/countries/`  the list of countries, and their shapes for the globe. The shapes load only
                  when someone has a country on a list or opens the big globe
- `src/paper/`    the treasure map behind every page, drawn by us too: the parchment, the
                  compass, and a trail that keeps clear of words. Mark a new card or icon
                  that sits right on the paper with `paperMarks`
- `src/search/`   place search; the only place that calls Nominatim
- `src/offline/`  the copy of the app that opens without a connection. The build lists
                  its files with `scripts/makeOfflineCopy.mjs`
- `src/theme/`    colours, type, spacing. Use these instead of one-off values.

Screens use what these folders expose, never the library behind them.
A lint rule enforces this, so storage or maps can be swapped in one folder.

## Rules
- Trip dates are `YYYY-MM-DD` text, not timestamps (avoids time zone bugs).
- The trip format is shared by the app, backup files and any other program. It has a
  version number. Changing it means updating `docs/trip-format.md`, the version
  and the code that upgrades old saved trips.
- Every trip and stop has a unique ID made on the device.
- A trip's dates and a place's location can both be empty. Work out Now, Upcoming,
  Possible and Past from the dates; never save them.
- Say "straight line" wherever we show a distance that isn't a real route.
- Home is a city, never an address. A country can be on both lists: been there, and on the
  wishlist because you'd go back. Disputed borders follow the UN.
- Work distances out in kilometres. `useDistances` says whether to show them in miles.
- Never silently delete a place. If its day disappears, move it to Maybe.
- Search runs when the user submits, not on every keystroke, and at most once a
  second. Repeated searches use the answer we have, and requests say which site is
  asking. Nominatim's rules: https://operations.osmfoundation.org/policies/nominatim/
- Show the map credit (OpenFreeMap, OpenMapTiles, OpenStreetMap) in full when a map
  first opens. A pane may slide over it, if lowering the pane shows it again. The
  small corner map has room for only the two we must show: OpenMapTiles and
  OpenStreetMap, as links right under it.
- MapLibre is large, so load it only through `src/map/loadMapCode.ts`. The rest of the
  app never waits for it.
- No secrets in the repo.

## Design
Follow Apple's Human Interface Guidelines (HIG) on web and in the later app.
**Apple guides how it behaves; the treasure map styles the content.**
If they clash, the HIG wins.
- Content first: the plan is the hero, the map helps from the corner, and controls
  stay quiet and few.
- Familiar patterns: back at top left, swipe actions, undo instead of "Are you
  sure?" where possible.
- Touch targets at least 44x44. Everything draggable also works with buttons.
- Text grows with the reader's text size setting. Respect safe areas, light and
  dark mode, and Reduce Motion. Never use colour alone to carry meaning.
- Changes count right away, without a Save button. A form with Add or Save is only for
  something that doesn't exist yet, or for typing a text.
- Every page has one `PageTitle`. It names the browser tab and tells VoiceOver which page
  opened. Icons beside words get their size from `iconSize`, so they grow with the text.
- Use the device's system font. Don't bundle Apple's fonts or icons on the web;
  their licences don't allow it.
- On web, match Apple's behaviour, not its materials: no imitation Liquid Glass.
  In the later app, use real native controls, which bring it for free.
- Accents: parchment tones, ink lines, dashed trails, one stamp-red accent.
  If decoration hurts reading, drop it. Original artwork only.
- Trip groups are the one exception to a single accent. Each has a colour and a
  shape: Now is a red target, Upcoming a teal dot, Possible a dashed ochre ring,
  Past an ink X.
- On the globe, markers are trips, the house is home, and colours are countries: green with
  a line around it for been there, dotted for the wishlist, green with dots for both.
- Trip cards are travel passes. Show only real details (no made-up seats or
  barcodes), and don't assume a plane.

## Commands
- `npm start`          run the app in a browser
- `npm run typecheck`  check the types
- `npm run lint`       check for common mistakes and the folder rules above
- `npm test`           run the tests, once as the website and once as an iPhone app
- `npm run build`      build the site into `dist/`, the same way Vercel does

GitHub runs typecheck, lint and test on every PR; Vercel runs the build. All must
pass before merging. Fix the cause of a failure; don't switch the check off.
Tests sit next to the file they test, as `name.test.ts`, but never in `src/app/`,
where Expo Router would treat them as screens.
