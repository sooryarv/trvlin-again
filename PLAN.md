# Plan

**Version 1:** create a trip, with dates or without them yet, add places to each
day, reorder them, and see them on a map. Saved on the device. No login, no paid
APIs.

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
- [x] Parchment map style, plus a night version.
      *Check: it matches the trip card, and street names are still easy to read.*
- [x] Trip format, written up in `docs/trip-format.md`, and its rules as plain
      functions with tests. Dates can be empty, and so can a place's location.
- [x] Storage: one interface and an on-device version.
- [x] Trip cards as travel passes, one kind for each group: a red stub for Now, a
      countdown for Upcoming, a dashed outline for Possible, and a torn, stamped
      pass for Past.
      *Check: with larger text, the stub drops below the main part.*
- [x] Trip list on one page, grouped into Now, Upcoming, Possible and Past. Empty
      groups are hidden, and Past shows the latest few with "See all".
- [x] "New trip" form. Leaving the dates empty makes it a Possible trip.
- [x] Edit and delete a trip. Shortening it, or removing its dates, moves leftover
      places to Maybe.
- [x] "Load sample trips" button (each preview link starts empty). It's now "See an
      example" on the front page. The same trips later become test data for the optimizer.

## 4. Trip screen
The plan is a list, and the map helps from the corner.

- [x] The trip as one list: each day in order, then Maybe.
- [x] Add a place by searching, then choose a day or Maybe. The search field stays in
      view as you scroll, and results take the place of the plan until you're done.
      *Check: real answers arrive on an iPhone.*
- [x] Add a place by name only, like "Dinner with Ana". It has no pin.
- [x] Give a place without a pin a location, by searching for it: tap the place, then
      "Add a pin". It keeps the name you gave it.
- [x] Small map in the lower right corner. It follows the day you're reading, and a
      day without pins keeps the one before it. The whole map is one button. It steps
      aside while you search and makes room for the Undo message. Its credit is short
      and sits just under the map: "© OpenMapTiles", "© OpenStreetMap", each a link.
      *Check: every place and "Add" button can be scrolled clear of it.*
- [x] Pixel look for the small map, like a 16-bit adventure game: sand, sea, parks,
      main roads, the dashed trail and a dot for each stop. No little objects. It's
      drawn from the live map, by day and night. A new day appears a few pixels at a
      time.
      *Check: a few different cities are easy to recognise, and scrolling the list
      stays smooth.*
- [x] Full-screen map with numbered pins, the dashed trail and a way to switch
      days. It replaces the tap-to-get-a-location test.
- [x] The whole trip as a list you can pull up over the map. It rests as a strip at
      the bottom, at half the screen, or nearly full, and remembers where you left
      it until the app closes. Each day is its own card. Scroll to a day and the map
      shows it. Tap a place or its pin and both stand out.
      *Check: dragging the pane, scrolling the list and moving the map never fight
      over one finger.*
- [x] Tap the small map to open the full-screen one, on the same day. The "Map" button
      is gone.
- [x] Open and close the map like a screen change in a game. It grows out of the corner
      over the trip, with every place staying on its spot, and then the pixels open up in
      blocks to show the detailed map. Closing is the same backwards. If you changed days
      on the big map, the list is on that day too. Reduce Motion gets a simple fade.
      *Check: no jump or flash either way, and it never feels slow.*
- [x] Trail length for the day, updating as you reorder.
- [x] Move a place to another day or to Maybe; remove it with undo.
- [x] Reorder with "Move up" and "Move down".
- [x] Swipe a place left to move it to another day or remove it, on the trip page and in
      the list over the map. Undo covers both.
      *Check: swiping sideways never fights with scrolling.*
- [x] Rename a place.
- [x] A short note beside each day's title, like "Beach day" or the part of the city
      you're in. It has a length limit, so it stays a label.
- [x] Reorder by dragging a three-line handle on the right, on the trip page and in
      the list over the map. Up or down from there drags, and left swipes. Drag to another day too, or to one with nothing on it. The
      other places move apart, and a dashed outline shows where it lands. Holding a
      place at the edge scrolls the list. The small map hides while you drag.
      *Check: scrolling and dragging never fight over one finger.*

## 5. Make it feel like an expedition
- [x] Pixel globe at the top of the trip list, in the same 16-bit look, with a pin
      for each trip. Each group has its own shape and colour. It spins once, then
      rests on the current or next trip. Flick it to spin it, or tap a pin for the
      trip's name, which opens the trip. The key under it jumps to each group.
      Pins that would overlap move apart. Reduce Motion gets no spin.
      *Check: it's smooth on an iPhone, and swiping up on it still scrolls.*
- [x] Ticket moment: the first time you open the app after a trip ends, its pass waits
      near the top, under "Welcome back". Once it's on the screen, its stub tears off, a
      stamp lands, and its pin turns into an X. It plays once, and only for the latest
      trip if several ended. Next time the pass is with the other past trips. Reduce
      Motion gets a simple fade.
      *Check: nothing on the page jumps, and Undo still works while it plays.*
- [x] Clear empty and offline messages. A new trip says where to start. Without a
      connection, your pins and trail stay on both maps. The full map says what's
      wrong with a "Try again" button, and both maps retry by themselves once you're
      back online. Search already says what went wrong.
- [x] Trips open with no connection at all, like on a plane. The app keeps a copy of
      itself on the phone. With a connection you always get the newest version first, and
      then that one becomes the copy.
      *Check: it opens in Airplane Mode after closing Safari, and an update still arrives.*
- [x] A treasure-map background: pixel parchment with burnt edges, fold lines, a faint
      coastline, and a dashed trail that leads to an X at the bottom of the page. The
      globe sits in a pixel compass. The burnt edges stay still and the map moves with
      the plan. It has a night version. Cards stay plain, and the trip maps don't change.
      *Check: no trail runs behind small text, also with larger text turned on or a
      place added, and scrolling stays smooth.*
- [x] The trail draws itself: its dashes appear as you scroll down, and stay once drawn.
      With Reduce Motion on, the whole trail is there from the start. If it isn't smooth
      on an iPhone, we leave this out and keep the background above as it is.
- [x] Apple design review: every screen checked against the HIG, for VoiceOver, larger
      text, contrast, Reduce Motion and keyboards. Every page now has its own name, which
      VoiceOver says when it opens. Nothing runs off the screen at the iPhone's largest
      text size, and icons grow with the words beside them.
      *Check: with VoiceOver on, a trip and its map open at their names, and closing a
      box puts you back on what you tapped.*
- [x] A day's distance rolls to its new number when you move, add or remove a place, like
      the counter in a car. It takes 0.9 seconds and is red while it rolls. Reduce Motion
      changes the number at once.
- [x] Pins land on the full map in visiting order when you change days, 0.8 seconds for
      the whole day, with a little squash as they touch down. They don't when the map
      first opens, because it already unfolds then. When you swap two places their pins
      hop, and a new place's pin lands too. On the small map the dots hop for both. Reduce
      Motion just shows them.
- [x] Home Screen icon, plus export and import of trips as a backup file.
- [x] A front page for people without trips, in place of the empty list: a big globe that
      turns slowly, the app's name, one sentence that says what this is, "Start a trip",
      "See an example" and "Open a backup". "Start a trip" unrolls into a blank ticket,
      while the globe closes in until it fills the screen. Give the ticket a name and it
      flies to the list, while the globe settles into its compass. With Reduce Motion, the
      ticket fades in and nothing flies. The example is five made-up trips you can change
      as you like. A bar says none of it is saved, and leads back to your own. The page
      also has its own link, `/welcome`, to show it from a phone that already has trips.
      *Check: the page doesn't jump when the iPhone's keyboard comes up, and the ticket
      stays above it.*
- [ ] Try it on a friend who has never seen the app. Hand them the iPhone, ask them to
      plan two days somewhere, and don't help. Write down where they stop or hesitate,
      and fix that.
- [x] README as a short case study: the problem, design choices and screenshots,
      then the data model and what comes next. Look at it again after the test with a
      friend.

**Version 1 is done when** someone new can plan a two-day trip on an iPhone
without help, close Safari, and find it still there.

## The data, in one picture
    Trip   id, name, start date, end date (both empty = Possible),
           whether its ticket moment has played
    Stop   id, trip id, name, latitude, longitude (both empty = name only),
           day number (empty = Maybe), position in that day
    Day    trip id, day number, note (only days that have one)

- Stops store "day 2", not "13 May". Moving the whole trip by a week keeps the plan.
- These are already three database tables, so Supabase can use the same shape.
- Now, Upcoming, Possible and Past are worked out from the dates, never saved, so
  they can't go out of date.
- A trip without dates has no days yet, so all its places are in Maybe.
- A trip's pin on the globe is its first place that has a location.
- An optimizer only has to change "position". It never touches anything else, and
  it skips places without a location.

## Decisions
| Choice | Why | What we give up |
|---|---|---|
| Expo, web first | One codebase; a link is the fastest way to test and share | Some web polish takes extra work |
| Static site on Vercel | No server to run; every PR gets a link | No server features until accounts arrive |
| MapLibre + OpenFreeMap | Free, open, no key, and we can restyle it | No uptime promise |
| Our own map style instead of a ready-made one | It matches the app in light and dark, and loads about half as much map data | We look after it: 35 layers, and shops and bus stops aren't shown |
| North always stays up | Nobody gets lost, and no compass button is needed | You can't rotate or tilt the map |
| Search sends only the words | The search service never learns which trip you're planning or where | Places near your trip don't come first, so you may need to add the city |
| Nominatim search, plus adding by name | Free, no key, and rules that fit how we search. We started with Photon, but it turns our site's searches away | One search a second and no searching as you type. Fussier about typos. Replace it if the app grows. No adding by tapping the map |
| Save on the device | No login, instant, private | One device only; Safari may clear a site's data after 7 days of Safari use without a visit |
| Storage behind an interface | Supabase can replace it in one folder | A little more code up front |
| One documented trip format | App, backups, database and Python all agree | Changes need a version number and an upgrade step |
| Refuse data we can't read, with a reason | A wrong guess could quietly ruin a trip, and the original stays untouched | A damaged file needs fixing before it opens |
| Undo goes back to the trips from just before | One small piece of code covers every change, so nothing needs an "Are you sure?" | Only the last change can be undone, until your next tap |
| The browser's own date picker | iPhone users already know it, and it needs no library | It looks different in each browser, and the phone app needs its own |
| Opening a backup adds to your trips | It can never wipe out newer ones, and it can be undone | A trip that's in both goes back to how it is in the backup |
| IDs made on the device | Trips made offline can sync later without clashing | IDs are long and unreadable |
| Straight-line trail length | Free, instant, and a fair "before" number for the optimizer | Not real walking distance |
| Automatic checks on every PR | Mistakes and broken folder rules show up before merging, with no computer needed | A short wait on each PR, and more tools to keep updated |
| Days, plus a Maybe list | Matches how people plan: "maybe" comes before "Tuesday" | One extra concept to teach |
| A trip can have no dates | "Someday" trips get a home, and dates alone sort every trip | Every screen has to cope with a trip that has no days |
| Our own small globe, not the map library | One globe for the welcome and the trip list, so there's no cut. The world outline is about 20 KB and works offline | We look after the drawing code, and it can't zoom into the real map |
| Colours named by job ("text", "accent"), with a contrast test | Light and dark share one set, and a change can't quietly become unreadable | Any new pair of colours has to be added to the test |
| Titles in the phone's own serif font | A hint of a travel journal, with nothing to download | Looks slightly different on each kind of phone |
| List first, small map in the corner | Planning is the job and the map is feedback | The big map is no longer the first thing you see |
| A short credit under the small map, the full one on the big map | The full credit would cover over a third of a map this small. [OpenStreetMap's rules](https://osmfoundation.org/wiki/Licence/Attribution_Guidelines) allow a credit beside the map, and [OpenFreeMap](https://openfreemap.org) says its own name is optional | About two more lines of height in that corner |
| A list you pull up over the full-screen map, resting at three heights | You see the whole trip and the map together, instead of one place at a time. People know it from Apple Maps | Dragging over a map is the trickiest interaction we have, so it needed the most testing. The list scrolls by itself, so pulling the list down doesn't close it; the bar does |
| The map credit stays still, and the pane slides over it | A credit that moves with the pane draws the eye for no reason. [OpenStreetMap's rules](https://osmfoundation.org/wiki/Licence/Attribution_Guidelines) let it be tucked away once someone starts using the map, if they can find it again | You lower the pane to read it. The pane always starts low when the app opens, so everyone sees the credit first |
| Trip groups on one page, not in tabs | The current trip comes first and nothing is hidden. Most people have too few trips to fill tabs | A longer page as trips add up |
| Trip cards as travel passes | The shape of the pass shows its group. Only real details: no made-up seats or barcodes | Taller than plain cards, so fewer fit on screen |
| Pixel art for the globe and small map only | It gives the app its own character where you glance. Text, buttons and the full map stay smooth, so what you read stays clear | Tiny islands and small details disappear, and we look after a second map look |
| Globe at the top of the trip list | A strong first impression, and its key doubles as shortcuts | Only the current trip fits on the first screen. Pins that are close together move apart, so one can sit a little off its place |
| A trip that just ended waits under "Welcome back" | You see its ticket moment without scrolling, and nothing jumps when it's over | One more heading, and until the app opens again that trip isn't with the other past ones |
| A shape and a colour for each trip group | Red alone can't separate four groups, and shapes work for people who can't tell the colours apart | A looser colour rule, for trip groups only |
| Apple's guidelines first, theme second | Feels familiar straight away, and carries over to the app | Less room for decoration; may feel a little foreign on Android |
| Real Apple controls only in the later app | Imitations on the web look slightly off and age badly | The web version looks simpler than the app will |
| Buttons before dragging | Works for everyone, and is a safety net | Two ways to do one thing |
| Dragging is our own code | The ready-made drag tools don't promise to work on the website, and ours is small enough to explain | We have to test it ourselves. The phone app will use Apple's own |
| The small map is the real map, read once and repainted as pixels | It works for any city, and nothing has to be drawn by hand | A second, hidden map uses some memory while a trip is open |
| The map's code loads after the plan | It's almost half the app. The list never waits for it | The small map shows your stops on plain sand for a moment |
| A copy of the app on the phone, used only when the site doesn't answer | Trips open anywhere, and an old copy can never get in the way of an update | About 3 MB of space on the phone. A weak connection waits 3 seconds before it opens the copy. The map's background isn't in it, only your pins and trail |
| Bookings go in the days, with a thin timeline on top (planned) | The timeline shows the whole trip and the days show what happens when. Each thing is said once | Day 1 starts lower, and adding a place by name takes one more tap |
| Every screen's code loads at the start | Opening a screen for the first time used to flash blank for 0.3 seconds | 7 KB more on the first visit, about 2% |
| A pin keeps your name for the place | "Dinner with Ana" says more than the restaurant's name | The plan doesn't say which restaurant the pin is on |
| Cities come from where you sleep (planned) | You know it for sure, and you enter it once for the whole trip. Guessing from pins would make a day trip look like a new city | Nothing shows until you add a hotel |
| A day's note is short, free text | It says what the day is about in your own words, and the app never guesses anything from it | 30 characters. It can't tell the app which city you're in; hotels will do that later |
| Swipe left only for Move and Remove | It's how iPhone apps delete. We tried both ways, and the same buttons on both sides felt odd | Swiping right does nothing for now. That leaves it free for something else |
| Drag handles on the right, where you also swipe | Everything you do to a place starts in one area, and Apple puts its handles there too | One spot has to tell two moves apart, so a place lifts after a few points of movement, not on touch. The small map covers a few handles until you scroll |
| The map opens and closes in pixel blocks | It turns two very different maps into one place, and it's where the game feeling belongs: between screens, never over what you read | It takes about 0.6 seconds, a little longer than a plain fade |
| No quick delete with one long swipe | Places are easy to remove by accident, and Remove is only one more tap | One tap slower than Mail |
| A pixel treasure map behind the plan, with a trail that draws itself as you scroll | It matches the globe, and scrolling a trip feels like following a trail. Because the map moves with the plan, X's stay in the empty spots | The trail has to find a new way whenever the page changes length, and there's more movement on screen |
| Try first, sign up later (planned) | Apple says to put off sign-in for as long as possible, and anyone can look around without an account. It also works offline | Two places to keep trips, the phone and online, that have to agree |
| A front page for newcomers only | It says what the app is, and nobody with trips has to tap past it | You don't see it on a phone that has trips, so it also gets its own link |
| "Start a trip" asks for a name and nothing else | You're in your first trip after one word. Dates can come later | One tap more than going straight to the form, and dates wait until you edit the trip |
| The globe closes in when you start a trip | Every movement leads somewhere: the globe fills the screen, and then shrinks into the compass on your list | Once the ticket is open, the headline stays away until you come back to the page |
| Example trips live in memory only | You can try everything, and none of it can end up between your own trips or in a backup | Reloading the page forgets what you changed in the example |
| Your home base and countries live in the trip file (planned) | Backups, Undo and saving already cover that file | A backup then holds your home city, and says so |
| Two welcome questions, not five (planned) | Apple says to keep it short. Only home base and countries change what you see right away | No greeting by name until there are accounts |
| Hotels come before the route optimizer (planned) | The best order for a day depends on where it starts and ends. We first had it the other way around | The optimizer, our first big piece of data work, comes a bit later, and still gets a second look once a day can include a train |
| Where a day starts and ends is worked out, never saved (planned) | You enter a hotel once, and changing its nights updates every day by itself. Trip groups already work this way | A day can't start somewhere else, like at a friend's house |
| Hotels are big lines only when you check in or out (planned) | It takes up space when there's something to do there, and your places stay the main thing on other days | Not every day looks the same. We look at it again after a real trip |
| Both maps stay on your places when the hotel is far away (planned) | Showing both squashed three places in Sintra into one pile | You tap once more to see where the hotel is |
| Days get a trail grade, not a mark (planned) | "Tough" describes a day, like on a hiking trail. A "B-" would judge someone's holiday | It doesn't know about hills, opening hours or how long you stay, so it always says why |
| Countries you've visited are coloured land, not flags (planned) | Nothing can cover a trip's pin, and the globe fills up as you travel | It needs country borders, a bigger file than the coastline |

The dashed trail is a straight line between stops, not walking directions.

## Version 2: make it yours
Nowhere in the app can you say where you live or where you've been, and settings have no
home. It's all saved on the phone, so it needs no account. It starts once version 1 is
done.

- [ ] A mock-up to tap through: settings, the two questions, and the globe with coloured
      countries in a few looks, by day and by night. We agree on it first.
- [ ] Settings, opened with an icon at the top left of the trip list: the backup buttons
      (now at the bottom of the list), kilometres or miles, the map and search credits,
      what's saved and where, and "Delete everything" with Undo. The phone's region picks
      kilometres or miles until you do. No dark mode or text size setting, because the
      phone already has those.
- [ ] Two new parts in the trip format: a *profile* (home base as a city with its
      location, kilometres or miles, and whether the questions were asked) and
      *countries* (a two-letter code, and which list it's on: visited or wishlist). A
      country can be on both.
      *Check: older trips and backups still open. Opening a backup adds its countries and
      only fills in what you've left empty.*
- [ ] Home base, in Settings: a city, never a street address. It's a home icon on the
      globe, and when you're not on a trip the globe turns to it. A trip you're on comes
      first, then one that just ended, so its pin still turns into an X while you watch.
- [ ] Countries you've visited, with the wishlist as a second tab: one list by continent
      with a filter. It's all on the phone, so it works offline and needs no search
      service.
- [ ] Those countries on the globe: visited in a solid colour, the wishlist as a dotted
      pattern, and "12 countries" under it. Tiny ones like Malta get a dot.
      *Check: measure the borders file and the spin first. If it's too heavy, show only
      the number.*
- [ ] The two questions, after "Start a trip" on the front page: where's home, and where
      have you been? Each has Skip, and they're asked once. Settings can change both.
      *Check: someone who skips both still gets to their first trip.*

**Not yet:** starting a trip from the wishlist, and counting countries from past trips.

## Later, not now
Versions 3 to 5 are in the order we'd build them. The rest has no version yet.

### Version 3: hotels and a better order
In this order, because the best order for a day depends on where it starts and ends.

- Hotels (or any other place you sleep), one card each: a name, a place on the map, the
  first night and the number of nights. You enter it once, and every day starts and ends
  there. "Add" at the bottom of each day opens a small menu: Place or Hotel.
  - *The app works out the rest and never saves it.* A day starts where you slept last
    night and ends where you sleep tonight. So the first day only ends at a hotel, the
    last day only starts at one, and a day without a hotel looks like it does today.
  - *In the list, a mix:* on days you check in or out, the hotel is the first or last
    line of the day. On other days it's one quiet line under the day's name. This is a
    first version: look at it again after a real trip. Always the first and last line,
    or always the quiet line, are the two other ways we drew.
  - *On the maps:* a dark square with a bed, and a plain square on the small map. It has
    no number, so your places are still 1, 2, 3. A house would look like home base.
  - *A hotel far away:* both maps stay on your places. The way to it runs off the edge,
    and the full map has a bed there with the distance. Tap it to see both.
  - *Changing hotels:* the way between two cities doesn't count towards the day's trail,
    and the maps open on the city you'll sleep in.
  - *The day's distance grows,* because the way there and back counts too. In our
    mock-up, a day of 3.6 km became 11.2 km.
- Trail grades for days: Easy, Steady or Tough, from the number of places and the
  distance. Tapping one says why, like "6 places, 14 km in a straight line". It grades
  how full a day is, never how good it is. Choose the limits with the hotel in the
  distance, and later compare them with what people say in their trip reviews.
- Python route optimizer: a small API that suggests a better order for a day.
  Try every order on short days (the exact answer) and a faster shortcut on long
  ones, then report distance saved, speed, and how close the shortcut gets.
  In the app it's a suggestion you can accept or undo, never automatic.
  - *It starts and ends at your hotel,* or anywhere if there isn't one. The straight-line
    distance is the number to beat.
  - *Places you've ticked off stay where they are,* once ticking off exists. It only
    changes the order of the rest, so it can also help in the middle of a day.
  - *It needs our first small server.* Find a free one and agree on it before starting.
  - *Look at it again after version 4,* when a day can include a train.

### Version 4: the whole trip
- Travel and cars in the plan, as two more choices in the "Add" menu. Flights, trains,
  buses and ferries are tickets in the day. A car shows when you pick it up and when you
  return it. A thin timeline on top shows the whole trip, once there's something to put
  on it, and tapping a day goes there. Build travel first, then cars and the timeline,
  one at a time. They need new kinds of data: a place is one point, a journey goes from
  A to B, and a car lasts several days. Draw a two-week trip first, because that's where
  the timeline gets tight.
- Trips with several cities. Where you sleep decides the city, so cities come from
  your hotels and nobody picks a trip type. A hotel can start as only a city and a
  number of nights, like "Paris, 3 nights", with its name added later.
  - *Days:* a heading like "Paris · 3 nights" sits above that city's days. A trip
    with one city has no headings and looks like it does today.
  - *Trip card:* the route, like "Lisbon → Paris → Rome".
  - *Globe:* still one pin per trip. Tapping it shows a dashed trail with a small dot
    for each city, if they're far enough apart to see. Otherwise the name says
    "3 cities".
  - *Travel days:* a day belongs to the city you sleep in that night, and its trail is
    split at the journey. Otherwise a train from Lisbon to Porto would add 274 km.
  - *Changing your mind:* one more night can move the cities after it along by a day.
    The app asks first, because a hotel that's booked shouldn't move by itself.
  - *Still to decide:* whether the pin follows you to today's city during a trip.
  - *Not in the first version:* suggesting a city from your places ("Days 4 to 6 look
    like Paris. Add a hotel there?") and a better order for the cities.

### Version 5: accounts
- Accounts: a Supabase Postgres database where each person can only read their own
  trips, then the same trips on every device, then friends. Your name is asked here,
  when you sign up.
  - *Never required.* Settings and the front page offer it: "Keep your trips on every
    device".
  - *Nothing gets lost.* Trips on the phone move into the account, and the phone keeps
    its copy, so the app still opens offline or when the database doesn't answer.
  - *Leaving is easy.* "Delete my account" is there from the first day. Apple asks for
    that too.
  - *To decide first, because it can cost money:* Supabase's free plan
    [pauses a project after a quiet week](https://supabase.com/kb/faqs/platform/free-project-pausing),
    and [its built-in email only reaches our team](https://supabase.com/docs/guides/auth/auth-smtp),
    so sign-up codes need an email service. Its passkeys are still being tested, and
    signing in with Apple most likely needs their yearly paid membership. Check all of
    this again when we start.
- Photos on the map, placed by the location saved in each photo. They come after
  accounts because they'd soon fill the space a browser allows. Test first:
  iPhones can remove the location when you give a photo to a website.
- Passport: past trips as a collection of passes and visa stamps (illustrated,
  never scans of real documents, which hold personal data). This is also where you add
  the cities inside a country you've visited.

### No version yet
These four could make the app stand out. The first two belong together.

- A trip map that fills in. While you plan, the small map has all its colours. Once the
  trip starts it fades, and each place you tick off brings back the colours around it. At
  the end you have a finished treasure map to send to a friend. If you never ticked
  anything off, a past trip simply has its colours. The full map doesn't change, because
  you need it to find your way.
  - *Why faded:* we also drew a pencil sketch, but it got in the way of the trail at that
    size.
  - *Test first:* do people tick places off on a real trip, or does it feel like homework?
- Trip reviews, only for you. When a trip has ended, at most three taps: how was it
  (which becomes the stamp on its pass), were the days too full, just right or too empty,
  and what was the best place (which gets a mark on the finished map). No stars and no
  public reviews: those need accounts and someone to deal with spam.
- Places on your way. Between two stops, suggest places that are only a small detour.
  Work out how big a detour is worth it, and use open map data.
- A person who looks at your plan, for money. No AI. It needs accounts, payments and
  people who answer, so try it by hand first with three friends' trips.

The rest:

- The real walking route and time between two stops on our own map, instead of a straight
  line. Turn-by-turn directions stay in the phone's own maps app. It needs a routing
  service, so find a free one and agree on it first.
- AI suggestions for a day. Most trip planners have them, so this catches up more than it
  stands out. Every use costs money, and it needs a server that keeps a secret key.
  *Decide first* how it goes together with a person who looks at your plan, because "no
  AI" is what makes that one special.
- Expenses: who paid for what, on any trip, and a short list of payments that
  settles everyone up. One person can enter everything, so it needs no accounts.
- Our own place search, for a set of cities. A Python script takes a download of
  OpenStreetMap's data (never Nominatim, whose rules forbid it), keeps the places
  travellers care about, cleans them up and saves one small file per city. The app
  searches that file on the phone, so it's instant, works offline and nobody can
  turn it away. Measure it: how often is the right place in the top three?
  Nominatim stays as the backup for everywhere else.
  Start with MiniSearch, a small free search library that forgives typos. First
  test: list 30 real places in one city and count how many OpenStreetMap has. If
  it's weak on restaurants, try Overture Maps, another open set of places. If we
  ever need the whole world, run our own copy of Photon. Show the results on the
  small map too.
- XP and badges
- A layout for wide windows, like Safari or Chrome on a computer, or an iPad on its
  side. Everything works there today, but as a phone-sized column with empty space on
  both sides. With room to spare, the days sit on the left and the full map stays open
  on the right, so there's no small map to open. The trip list puts the globe beside
  the passes. Buttons and rows also react when you point at them with a mouse. The
  phone layout doesn't change.
- Livelier buttons: "Map", "Edit" and "New trip" are plain text today. Give them
  some of the app's character while they still clearly read as buttons.
- "New trip" and "Edit" as small boxes over the page you're on, instead of
  separate pages. Apple's own apps do this for short tasks.
- A date picker in our own style. Today's is the iPhone's own, which people
  already know and which works with VoiceOver, so ours has to match that.
- iPhone app, with native tab bar, sheets and maps. The animated welcome comes with
  it: something small, like a plane, circles the globe a couple of times and leaves
  a dashed trail, then the globe settles into its place at the top of the trip list.
  It plays the first time you open the app, a tap skips it, and Reduce Motion gets a
  simple fade. On the web it would mostly stand between people and their trips.
