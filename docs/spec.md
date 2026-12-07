# Spec

> **Note:** This is a more detailed design proposed by Shad3N. The source of truth is the submitted specification in [README.md](../README.md#špecifikácia). Where the two differ, the submitted specification wins unless the team agrees otherwise; open conflicts are listed under [Conflicts with the submitted specification](#conflicts-with-the-submitted-specification).

## Overview

TimelineInsert is a daily quiz game in the style of Wordle. The name players see is also TimelineInsert. Each day every player gets the same puzzle: a timeline that starts with one anchor card, and a series of event cards they insert one at a time into the correct place in time.

Goal. A catchy game that is hard to stop, built on engagement and positive reinforcement:

- a daily return habit, driven by day streaks, a countdown to the next puzzle, rewards and push reminders;
- extra play through an archive of earlier puzzles for signed-in players, which also pulls players toward creating an account.

Main parts

- Daily puzzle: one shared puzzle per calendar day, played once.
- Weekly challenge (optional, if implemented): a harder, themed extra puzzle open all week.
- Players: anonymous play needs no account. An account adds statistics, sharing, the archive and push reminders.
- Admin: an owner and admins look after the card bank and future puzzles.
- Card bank: events picked from Wikidata, which serves as an on-demand catalogue; only cards that are used are stored, with their images, in the database.

Language: English only. Devices: phone and desktop, equally.

Done means everything described in this spec is implemented. Items marked to be decided are settled through prototyping or at implementation time; see the [Open questions](#open-questions) section.

## Gameplay

### Daily puzzle

- One puzzle per calendar day, the same for every player. The set of cards is fixed in advance.
- Each player plays it once; it then stays locked until the next day.
- Day boundary: to be decided, leaning toward each player's local midnight.

### A turn

- The day opens with one anchor card already on the timeline, showing its date.
- Cards then arrive one at a time. The player puts each into a gap: before, between or after the cards already placed.
- A card can be placed by drag and drop or by tapping or clicking a gap. Both work on phone and desktop.

### Cards

- In the player's hand a card shows the event's text and an image. The category is not shown.
- Date visibility: the default is hidden in hand and shown once placed. A variant to prototype reveals all dates only at the end.
- A card's date is either a full date or a year only.
- If a puzzle contains even one year-only card, the whole puzzle becomes year-only: every card is shown and compared by year, and two cards from the same year count as correct in either order.

### Decided through prototyping

- Scoring. Areas to explore:
  - lives plus a count of correct placements;
  - total moves used plus an in-game streak.
- What happens to a card placed in the wrong gap.
- How many cards make up a puzzle.
- When dates are revealed (see above).

In-game streak: an unbroken run of cards placed correctly on the first try, within one game.

No leaderboard: the range of possible scores is too narrow to rank players meaningfully. _(Conflicts with the submitted specification, see [Conflicts](#conflicts-with-the-submitted-specification).)_

## End screen and engagement

End screen, once the day's puzzle is over:

- the full, correct timeline with dates;
- a score or result summary;
- a countdown to the next puzzle;
- an interesting fact, which can be one per card, one per puzzle, or about how players did (to be decided);
- an encouraging, supportive animation.

Engagement is a standing rule. The game leans heavily on engagement and positive reinforcement and should be catchy and hard to stop. The specific forms during play, such as feedback on a correct placement, on growing streaks, or on a miss, are decided while building. The rule applies throughout.

What brings players back

- Daily return: day streaks, the countdown, rewards and push reminders.
- More play today: the archive of earlier puzzles, for signed-in players. Anonymous players reach the countdown, and the end screen nudges them toward an account for the archive.

## Weekly challenge

Optional: built if implemented.

- An extra puzzle alongside the dailies, open all week. A new one opens on Sunday, using the same day boundary as daily puzzles.
- Harder than a daily puzzle:
  - more cards;
  - dates closer together;
  - themed on one topic or one series of events.
- Anyone can play it, guests included, once per week.
- It is built the same way as dailies: generated ahead by the scheduled job, admins can rebuild or hand-build future weeks, and can create a missing puzzle for the current window.
- Past weekly challenges go to the archive for signed-in players.

## Players and accounts

### Anonymous play

- Playing needs no account.
- An anonymous player is a guest user stored in the database through Better Auth's anonymous plugin and tied to a browser cookie. Their "played today" record lives there.
- Clearing cookies allows a replay, and that is accepted: anonymous play is not tamper-proof.
- A guest is deleted 1 day after its latest activity. Someone who plays anonymously every day therefore keeps the same guest.
- Guests see no day streak and no statistics.

### Accounts

- Sign-in methods:
  - email and password, with no password reset for now;
  - Google;
  - Discord.
- An account gives:
  - stored personal statistics;
  - sharing;
  - the archive of earlier puzzles;
  - push reminders.
- When an anonymous player signs in or creates an account, only today's game moves into the account. Older guest results and any guest streak are left out.

### Archive

- Earlier daily puzzles, and weekly challenges if implemented, for signed-in players only.
- Each archive puzzle can be played once, like a daily puzzle.
- Archive games count in the player's own statistics, but not in a puzzle's global statistics, and they never extend or repair the day streak.

## Statistics, sharing and reminders

### Personal statistics (accounts only)

- What they contain is decided at implementation time.
- They include archive games.
- Day streak: consecutive days on which the player played that day's daily puzzle. Only the daily puzzle extends it; the archive never repairs a gap.

### Global statistics

- Per-puzzle aggregates, such as how all players did on a puzzle or its most-missed card.
- They count every daily game, guests included. A guest's game stays in the aggregate after the guest is deleted.
- Archive games are not counted.

### Sharing (accounts only)

- Aimed at social media, including image export.
- The exact form is to be decided.

### Push reminders (accounts only, opt-in)

- Browser push notifications, sent:
  - when a new puzzle is out, at the player's day start;
  - when the streak is at risk, later in the day if today's puzzle is not played yet;
  - at a time the player chooses.
- They are sent from 24 daily Vercel cron jobs, one per hour, each firing at some point within its hour. The free Hobby plan allows each cron job to run at most once a day.

## Admin

### Two levels

- Owner: the account named in an environment variable. Only the owner grants and removes the admin role. It stays owner for as long as the variable names it.
- Admins: any number, granted by the owner. They do not touch roles.

### What admins do in the app

- Create brand-new cards and edit any card by hand, including replacing its image and entering credit for an uploaded image.
- For any future day or week: run the generator again, or build the puzzle from scratch. A hand-built puzzle replaces the generated one for that date.
- Published current puzzles and archived puzzles never change.
- There is no file import in the app. The bulk bank is loaded outside it; see the [Card bank](#card-bank-and-puzzles) section. _(Conflicts with the submitted specification, see [Conflicts](#conflicts-with-the-submitted-specification).)_

## Card bank and puzzles

_Status: undecided._

### Card bank

- Wikidata is the catalogue. The database stores only cards that are used, picked by an admin or by the generator (D-3).
- A card is a Wikidata item plus one of its date properties. The item and the property together identify a card, so an item can give several cards: Napoleon gives a birth card and a death card.
- The default card text is the item's label plus a verb template for the property, e.g. inception → "Great Pyramid of Giza is built". Templates follow what a property really means, not its name: Apollo 11's `P620` "landing" is the return to Earth. Admins can edit the text of a saved card.
- Kinds of dated facts in scope:
  - events: point in time (`P585`), start and end (`P580`/`P582`);
  - built and founded: inception (`P571`), dissolved (`P576`), official opening (`P1619`);
  - people: birth and death (`P569`/`P570`);
  - works and discoveries: publication (`P577`), discovery or invention (`P575`), artworks and scientific theories through inception;
  - vehicles: first flight (`P606`), service entry (`P729`), service retirement (`P730`);
  - spaceflight: launch (`P619`). `P620` "landing" is the return to Earth;
  - species: start and end of a taxon's existence (`P580`/`P582`);
  - laws: effective date (`P7588`), point in time;
  - endings: dissolution and abolition (`P576`), retirement;
  - dates on other statements: position held (`P39`, e.g. "Victoria becomes monarch of the United Kingdom"), award received (`P166`), significant event (`P793`). For these, the statement's value (the position, award or event) is part of the card's identity.
- Conflicting dates. When an item has several values for a card's date, the catalogue uses Wikidata's preferred value and skips the item if none is preferred. Items are always chosen by Wikidata id, never by label, since labels repeat.
- Missing dates. For a well-known fact Wikidata doesn't date (Wright Flyer, Homo sapiens, the 1994 proof of Fermat's Last Theorem, the Alps), an admin creates the card by hand.
- Ranges. A card asks for either the start or the end of a range, never both: "Ming dynasty begins" and "Ming dynasty ends" are separate cards.
- Any date precision is in scope, deep time included, from billions of years down to a day. A card's date carries its precision. BCE years are converted from Wikidata's astronomical numbering, where `-2559` means 2560 BC.
- Dates are shown by their precision ("1500s", "1.9 million years ago"), with "c." added when Wikidata marks a date as approximate.
- Ties. Two cards whose date uncertainty overlaps count as correct in either order.
- The mechanism stays simple and narrowly scoped: no admin review of conflicting dates, and no extra kinds beyond those listed.
- Each saved card stores its item's sitelinks (the number of Wikipedia editions with an article on it), sorted into difficulty tiers.
- Cards carry hierarchical topic tags instead of one category:
  - A tag is a Wikidata item, stored with its Q-id and English label. There is no own tag list or mapping.
  - Tags follow Wikidata's "part of" chain (`P361`), e.g. Battle of Stalingrad → Eastern Front → World War II.
  - Tags are stored flat, with ancestors filled in: a saved card gets its tags plus all their ancestors, so finding every card under a node is a plain lookup by tag.
  - Kinds that are rarely "part of" anything (people, buildings, works, vehicles, species) are tagged by hand by an admin.
  - The era is an implicit topic: it comes from the card's date, without a stored tag.
- Each card holds:
  - card text;
  - its Wikidata item and date property, absent on cards an admin created by hand;
  - a date with its precision;
  - topic tags;
  - sitelinks;
  - an image;
  - the image's author, licence and source link.
- The game shows that image credit to players. Where it appears is decided at implementation time.
- A card's description is hidden while the player is guessing, since Wikidata descriptions often state the date itself ("1946–1954 French colonial war in Vietnam").
- Images are stored in the Turso database and served through cacheable URLs. A card references its image. Images may be changed in place, since an image change does not affect play.
- When a card is saved, its image is normalized to 640×480 (4:3) WebP at quality 80, cropped to fill the frame toward the most detailed region. The size is an app constant, not stored per image.

### Catalogue (D-3)

- The server fetches catalogue sets from the Wikidata Query Service through the GET route `/api/cards`, with query parameters choosing the set. A request fetches one set, and the client merges several sets itself.
- A catalogue request takes a free combination of optional filters: date sources, "part of" node, "instance of" class, minimum sitelinks. Choosing one topic or kind is a property of the generation algorithm, not of the catalogue. The SPARQL is built from one template per date-source type (date on the item, or date on another statement); several date sources become a `UNION`.
- A very broad request can exceed the query service's ~60 s limit; the caller passes enough filters. Each filter combination is its own cache entry.
- Items without an image stay in the catalogue. The generator uses only well-defined entries, with no field missing; an admin may pick any entry.
- The function returning a set's parsed entries is cached with plain `'use cache'` and `cacheLife('max')`. The SPARQL fetch itself is not cached. A set missing from the cache is fetched again on its next request.
- The fetch runs in `src/wikidata/query-service.ts`, with a ~65 s client timeout, and its response is validated with zod.
- The response is marked `Cache-Control: public, immutable`, so the browser keeps it as well.
- Free filters run in the browser over the cached set.
- Saving a card downloads its image and credit once, following Wikimedia's rules for automated tools:
  - a descriptive User-Agent naming the project's GitHub repository;
  - at most 2 parallel downloads and 25 Mbps;
  - waiting as `Retry-After` asks, at most 60 s in the import script; a save in the admin does not wait and tells the admin when to try again;
  - only standard thumbnail widths.

### Puzzles

- A daily scheduled job builds puzzles some days ahead, so admins can review and rebuild them. If today's daily or the current weekly puzzle is missing, admins can create it during its open window.
- Puzzles created or regenerated through the admin interface are drafts until explicitly published. Drafts are not playable; publishing a puzzle for an open window makes it available immediately.
- By default each puzzle is generated with no input. The generator picks a theme node from the tag hierarchy, queries the catalogue under it, and saves its picks as cards, so the game runs on its own.
- Each puzzle gets a difficulty label from a score combining its cards' sitelink tiers with how close their dates are. Closeness counts only where the order is certain, and it is measured relative to the puzzle's time scale: 10 years apart is close in one century, but not across 4,000 years.
- When a puzzle's day starts, it snapshots its cards: text, date and credit, plus a reference to the image. Later card edits affect only future puzzles.

## Stack

- Next.js 16 (App Router, `src/` directory, Tailwind CSS 4, React Compiler, Cache Components) with React 19 and TypeScript 7, managed with pnpm.
- Backend inside the Next.js app, deployed on Vercel, within free tiers.
- Database: Turso, accessed through Drizzle ORM. It holds accounts, guests, the card bank, images, puzzles and statistics.
- Auth: Better Auth, with users in Turso:
  - anonymous plugin for guests;
  - email and password;
  - Google and Discord;
  - admin roles managed by the owner.
- Scheduled work: Vercel cron jobs:
  - one daily job builds puzzles ahead;
  - 24 daily jobs, one per hour, send reminders and clean up guests.
- Lint and format: oxlint and oxfmt, configured as in the sibling course repositories.

## Open questions

### Conflicts with the submitted specification

The submitted specification in [README.md](../README.md#špecifikácia) is the source of truth. These points in this design differ from it or leave it out. For each, the team decides whether to implement the submitted requirement or agree a change with the course tutor.

1. **Leaderboard.** Submitted: guests see a leaderboard, and a leaderboard of answers is built each day. This design: no leaderboard, since the score range is too narrow to rank players.
2. **Bulk import by file upload.** Submitted: admins can bulk import cards by uploading a file. This design: no file import in the app; the bulk bank is loaded outside it.
3. **Achievements and display name.** Submitted: the user creates a display name, and the profile shows personal statistics and achievements. This design mentions neither.
4. **Server-validated game state.** Submitted: the server holds and validates the state of every game, the player can act only on their current card, and the API never reveals the correct answer. This design does not state it.
5. **Move events for analytics.** Submitted: player moves are stored in an event database for analytics. This design does not mention it.
6. **Scoring and lives.** Submitted: the score comes from the number of moves and mistakes, with optional lives as a maximum number of mistakes. This design leaves scoring to prototyping; the result must still fit the submitted rule.
7. **Game history.** Submitted: the profile shows a history of games with the date and statistics of each game. This design covers personal statistics but not a per-game history.
8. **Public result pages.** Submitted: guests can see public result pages. This design has sharing for accounts only and no public result pages.

### Settled through prototyping

- Scoring model.
- What happens to a wrongly placed card.
- Cards per puzzle.
- Date reveal: hidden in hand and shown once placed (default), or all dates at the end.

### Settled at implementation time

- Day boundary, leaning toward each player's local midnight.
- Contents of personal statistics.
- Exact form of sharing and of the exported image.
- The interesting fact on the end screen: per card, per puzzle, or about how players did, and where it comes from.
- The specific reinforcement mechanics during play.
- Where image credit is shown.

### Card catalogue, still being shaped

- How eras are bounded and named when used as implicit topics.
- Which hierarchy nodes are too broad for one query and the ~60 s timeout.
- How an admin-made card gets its image and credit.
- The exact difficulty score: tier boundaries, and the weights of sitelinks against date closeness.

### Not yet listed

- What is deliberately out of scope.
