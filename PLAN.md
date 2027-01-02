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
      example" on the front page.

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
- [x] Dates where you need them. The first ticket has room for "Starts" and "Ends", and one
      word is still enough. A trip without dates shows two boxes at its top. Once it has
      them, they fold into one line, and a tap on it brings the boxes back. A new date counts
      right away, with Undo when places move to Maybe. The trip's name opens a small menu
      with Rename and "Delete trip", so there's no Edit page any more.
      *Check: pick a start and an end with the iPhone's own calendar. The boxes stay open
      until you tap Done or something else.*
- [ ] Try it on a friend who has never seen the app. Hand them the iPhone, ask them to
      plan two days somewhere, and don't help. Write down where they stop or hesitate,
      and fix that.
- [x] README as a short case study: the problem, design choices and screenshots,
      then the data model and what comes next. Look at it again after the test with a
      friend.

**Version 1 is done when** someone new can plan a two-day trip on an iPhone
without help, close Safari, and find it still there.

## 6. Version 2: make it yours
The app starts to know a little about you. It's all saved on the phone, so it still needs no
account. Each task comes onto this list when we start on it.

- [x] Settings, behind a cog wheel at the top left of the trip list: what's saved and where,
      with the backup buttons that used to sit at the bottom of the list, who the maps and
      the search are from, and "Delete everything" with Undo. No dark mode or text size
      switch, because the phone already has those.
      *Check: deleting leads to the front page, and Undo brings every trip back.*
- [x] Kilometres or miles, in Settings. Until you choose, it goes by the phone's region.
      *Check: every day of a trip changes, and the choice is still there after closing Safari.*
- [x] Home base, in Settings: search for your city, and a house marks it on the globe. When
      you're not on a trip, the globe rests there. Choosing it ticks the country it's in too.
      It only finds cities, towns and villages, so nobody saves an address by accident.
      *Check: the house drops where you live, and one Undo takes back all of it.*
- [x] The countries you've been to and the ones you'd like to see, in Settings: by continent,
      with a field that finds one as you type. The globe turns to a country you tick and
      colours it in: green with a line around it if you've been, dotted if you'd like to go,
      and green with dots if you've been and you'd go back. You can say when you were last
      there: a month and a year, or only the year.
      A line under the globe on the trip list says how many, and leads to the lists.
      *Check: small countries like Malta show up too, and the globe still spins smoothly.*
- [x] Two questions after your first trip: "Where's home?" and "Where have you been?". They
      come up from the bottom once your ticket has landed, and the globe above them shows each
      answer right away. Home needs an answer, and the countries can be skipped. They come once,
      and Settings has the same two things. If the search can't be reached, home is asked again
      the next time the app opens, so nobody is locked out.
      Someone who already has trips isn't asked.
      *Check: there's no way past the first question without a city, and once both are done they
      don't come back.*
- [x] A big globe: tap the one on the trip list and it grows until it fills the screen. Turn it
      every way, pinch it, or tap a country to fly there. Borders and the names of your
      countries appear as you get closer. A card at the bottom says what you tapped: when you
      were last in a country, or which trip a marker is, with a button to open it. Pull the
      card up for a list of your countries, so nothing depends on finding one on the globe.
      Two buttons do the same as pinching. Back goes to the whole globe first, and then the
      globe shrinks into the one on the list.
      *Check: it grows and shrinks without a jump, turning it stays smooth, also on an iPad, and
      small countries are easy to tap.*

## The data, in one picture
    Profile  kilometres or miles (empty = go by the phone),
             home: a city's name, latitude, longitude (all empty = not set),
             whether the two welcome questions were asked
    Country  two-letter code, been there or on the wishlist (you'd go back = both),
             last visit: a year and a month, or only a year (can be empty)
    Trip     id, name, start date, end date (both empty = Possible),
             whether its ticket moment has played
    Stop     id, trip id, name, latitude, longitude (both empty = name only),
             day number (empty = Maybe), position in that day
    Day      trip id, day number, note (only days that have one)

- Stops store "day 2", not "13 May". Moving the whole trip by a week keeps the plan.
- Trips, stops, days and countries are plain lists, the same shape as database tables. The
  profile would be a table with one row per person.
- Now, Upcoming, Possible and Past are worked out from the dates, never saved, so
  they can't go out of date.
- A trip without dates has no days yet, so all its places are in Maybe.
- A trip's pin on the globe is its first place that has a location.
- Putting a day in a new order only changes "position", and nothing else.

## Decisions
| Choice | Why | What we give up |
|---|---|---|
| Expo, web first | One codebase; a link is the fastest way to test and share | Some web polish takes extra work |
| Static site on Vercel | No server to run; every PR gets a link | No server features |
| MapLibre + OpenFreeMap | Free, open, no key, and we can restyle it | No uptime promise |
| Our own map style instead of a ready-made one | It matches the app in light and dark, and loads about half as much map data | We look after it: 35 layers, and shops and bus stops aren't shown |
| North always stays up | Nobody gets lost, and no compass button is needed | You can't rotate or tilt the map |
| Search sends only the words | The search service never learns which trip you're planning or where | Places near your trip don't come first, so you may need to add the city |
| Nominatim search, plus adding by name | Free, no key, and rules that fit how we search. We started with Photon, but it turns our site's searches away | One search a second and no searching as you type. Fussier about typos. Replace it if the app grows. No adding by tapping the map |
| Save on the device | No login, instant, private | One device only; Safari may clear a site's data after 7 days of Safari use without a visit |
| Storage behind an interface | Where trips are saved can change in one folder | A little more code up front |
| One documented trip format | Saved trips and backups use one format, and any other program can read it | Changes need a version number and an upgrade step |
| Refuse data we can't read, with a reason | A wrong guess could quietly ruin a trip, and the original stays untouched | A damaged file needs fixing before it opens |
| Undo goes back to the trips from just before | One small piece of code covers every change, so nothing needs an "Are you sure?" | Only the last change can be undone, until your next tap |
| The browser's own date picker | iPhone users already know it, and it needs no library | It looks different in each browser, and the phone app needs its own |
| Opening a backup adds to your trips | It can never wipe out newer ones, and it can be undone | A trip that's in both goes back to how it is in the backup |
| IDs made on the device | They work offline, and two phones never make the same one | IDs are long and unreadable |
| Straight-line trail length | Free, instant, and it works offline | Not real walking distance |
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
| Every screen's code loads at the start | Opening a screen for the first time used to flash blank for 0.3 seconds | 7 KB more on the first visit, about 2% |
| A pin keeps your name for the place | "Dinner with Ana" says more than the restaurant's name | The plan doesn't say which restaurant the pin is on |
| A day's note is short, free text | It says what the day is about in your own words, and the app never guesses anything from it | 30 characters. It can't tell the app which city you're in |
| Swipe left only for Move and Remove | It's how iPhone apps delete. We tried both ways, and the same buttons on both sides felt odd | Swiping right does nothing for now. That leaves it free for something else |
| Drag handles on the right, where you also swipe | Everything you do to a place starts in one area, and Apple puts its handles there too | One spot has to tell two moves apart, so a place lifts after a few points of movement, not on touch. The small map covers a few handles until you scroll |
| The map opens and closes in pixel blocks | It turns two very different maps into one place, and it's where the game feeling belongs: between screens, never over what you read | It takes about 0.6 seconds, a little longer than a plain fade |
| No quick delete with one long swipe | Places are easy to remove by accident, and Remove is only one more tap | One tap slower than Mail |
| A pixel treasure map behind the plan, with a trail that draws itself as you scroll | It matches the globe, and scrolling a trip feels like following a trail. Because the map moves with the plan, X's stay in the empty spots | The trail has to find a new way whenever the page changes length, and there's more movement on screen |
| A front page for newcomers only | It says what the app is, and nobody with trips has to tap past it | You don't see it on a phone that has trips, so it also gets its own link |
| "Start a trip" needs only a name, and takes dates if you have them | You're in your first trip after one word. With dates it lands as Upcoming and counts down | A ticket with three things to fill in looks a bit more like a form |
| Dates are changed on the trip itself, and there's no Edit page | You see your days change while you pick. Undo does the job of Save and Cancel | An accidental date counts too. Until you leave the boxes, going back to the old date puts every place back |
| The boxes only fold when you tap | On an iPhone, closing the calendar also leaves the box. Folding then would hide "Ends" before you got to it | They stay open until you tap Done or something else |
| A small arrow beside the trip's name, for renaming and deleting | You rarely need them, so they don't take up a button. Apple's own apps put such a menu at the name too | Someone has to notice the arrow |
| The globe closes in when you start a trip | Every movement leads somewhere: the globe fills the screen, and then shrinks into the compass on your list | Once the ticket is open, the headline stays away until you come back to the page |
| The two questions come after the first trip, not before it | You've made something before we ask anything, and the globe is there to show the answers. Two is all we ask, because every question more is a reason to leave | You're asked in the middle of starting, when you may just want to look at your trip |
| Home needs an answer | The app is built around it: the globe rests there between trips, and everyone sees their country colour in once. A city is enough, and it can be changed later | Apple advises keeping such questions optional, and some people will leave instead of answering. Only the first question works this way |
| If the search can't be reached, home is asked again next time | Without a connection nobody could answer, and their trip would be stuck behind the question | Someone can put it off by being offline, until the next time they open the app |
| The questions are in a pane, not on pages of their own | The globe stays in view and turns to each answer, so the question explains itself. It's the pane from the map page | Less room for the list of countries, and very large text covers most of the globe |
| Whether you were asked is saved with your trips | Undo, backups and "Delete everything" already look after that file. Until you finish, closing the app only means you're asked again | A new version of the format for one true or false |
| Kilometres or miles is saved in the trip file, beside the trips | Saving, Undo and backups already look after that file, so nothing new has to | The format gets a new version, and an app from before it can't open the file |
| Distances are worked out in kilometres, and only turned into miles to show them | One number to test, and changing your mind changes no trip | A little rounding, in the last digit |
| "Delete everything" has Undo instead of a question | It works like deleting one trip, and nobody has to stop at a warning | Undo is there until your next tap. After that, only a backup brings trips back |
| Home is a city, never an address | It's enough for a house on a globe, and the file never holds where you live | If your village isn't on the map, you pick the nearest town |
| Between trips, the globe rests on home instead of on the next trip | It shows where you are: on a trip, or at home | The next trip can be round the back. It's still in the list and one flick away |
| A country can be on both lists, as two rows | You've been, and you'd go back. Each row says one thing, so neither list has to know about the other | Going somewhere doesn't end the wish by itself. It turns into "I'd go back", and one tap takes it off |
| The last visit is a month and a year, or only a year | That's what people remember years later, and "2019" beats nothing | One date for each country, not a row for every visit |
| Disputed borders the way the UN draws them | One rule from outside, instead of us deciding each case. The list is the UN's members and observers, plus Kosovo and Taiwan | Not everyone will agree with every line. Greenland counts as Denmark, and Hong Kong as China |
| The shapes of countries load once you have a country on a list, or open the big globe | 28 KB that a new visitor never waits for | The colours come a moment after the globe |
| A tap anywhere on the small globe opens the big one | The same thing happens wherever you tap, and markers that are close together come apart once you're closer | Opening a trip from its marker takes one tap more. The trip is also in the list right below |
| The big globe is our own drawing too, not the map library | It's the same globe, so it can grow without a cut, and it works without a connection | Up close the coasts are coarse, and there are no cities or streets on it. That's what a trip's map is for |
| One piece of code draws every globe | The big one starts exactly on top of the small one, dot for dot, and a change to the look only has to be made once | It had to become about twice as fast, because a full iPad screen has twenty times as many dots as the small globe |
| A tap next to a small country counts too | Malta is smaller than a fingertip, even from close by. One of yours wins from a neighbour that's a little nearer | At a distance you can't tap a country that's too small to see, unless it's on one of your lists |
| Only countries on our list can be tapped | Every one has a name and a colour we can show | Greenland and Antarctica do nothing. Greenland counts as Denmark, but you can know Denmark well without having been there |
| Countries too small for our pixels get a mark | About sixty of them would show as three dots or none, and that's no fun if you've been there | The mark is bigger than the country, and it has no shape |
| Example trips live in memory only | You can try everything, and none of it can end up between your own trips or in a backup | Reloading the page forgets what you changed in the example |

The dashed trail is a straight line between stops, not walking directions.

## After version 1
This plan holds what's built and what we're building now. Ideas for later are kept
somewhere else, and each one comes here when we start on it.
