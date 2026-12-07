# Card bank: design

Issue #2 (príprava db základného setu). Status: draft for review.

## Intent

The game needs a bank of event cards before puzzles can be generated. The goal is a bank of about 2,000 cards, enough to generate daily puzzles for roughly a year; cards may repeat across puzzles. Cards should be the best-known events from many different areas, so that a player with a general overview has a fair chance to place them.

The submitted specification ([README](../README.md#špecifikácia)) asks for "pre-generated cards from a dataset (many)" and bulk import. This design covers building that bank once, reproducibly, from the repository.

## Goals

- About 2,000 approved cards, each with an image and its credit (author, licence, source).
- Spread across areas (history, science, arts, technology, religion, sport, …) and across eras, not dominated by one topic or the 20th century.
- Well known: a person with a general overview has heard of almost every card.
- Reproducible: the bank can be rebuilt into any database (local or Turso) from files in git.
- Every card is reviewed before it enters the bank.

## Non-goals

- The puzzle generator, the admin interface and the bulk-import upload in the app. The import script is written so the admin upload can reuse it later.
- Hierarchical topic tags through "part of" (`P361`) from [docs/spec.md](spec.md#card-bank). One `area` per card for now; tags can be added later as a `card_tags` table.
- Several cards per Wikidata item. One card per item keeps the bank varied.
- Hand-made cards. Every card comes from a Wikidata fact through the import; facts Wikidata does not date (e.g. Wright Flyer, Homo sapiens) are left out (decided by the team).

## Anti-goals

The bank fails, even if it technically works, if it contains:

- obscure cards (minor sports seasons, local elections, little-known companies);
- cards whose visible text gives away the date ("1946–1954 French colonial war");
- non-free images or images without credit;
- near-duplicates that are the same event twice (e.g. "World War II begins" and "Invasion of Poland").

## Constraints

- Stack already chosen: Turso (libSQL, hosted SQLite) through Drizzle ORM, deployed on Vercel, free tiers only.
- Wikimedia rules for automated tools: descriptive User-Agent (`wikimediaUserAgent` in `src/const.ts`), at most 2 parallel downloads, honour `Retry-After`, standard thumbnail widths only.
- Wikidata Query Service times out after ~60 s, so queries must be batched.
- English only.
- The existing Wikidata code in `src/wikidata/` imports `server-only` and uses `'use cache'` / `cacheLife` from Next.js. Scripts run outside Next.js, so the parsing logic has to be callable without those (see [Left to the builder](#left-to-the-builder)).

## Approaches

| Approach                                                                                | Trade-off                                                                                                                                                                                                        |
| --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A. Script, candidates by sitelinks per area                                             | Simple, one source. Sitelinks favour sports seasons, elections and companies, so much more to reject in review.                                                                                                  |
| **B. Script, candidates from Wikipedia's Vital articles, dates from Wikidata** (picked) | Vital articles (level 4, ~10,000 topics) is a list hand-curated by Wikipedia editors and already split by area, so it matches "general overview" closely and balances areas by itself. One more source to fetch. |
| C. Build the bank in the app through the admin interface                                | Depends on login and the admin UI (issues #3, #6), which are not done; a one-off fill does not need it.                                                                                                          |

**Picked: B.** It is closest to "well known to a person with a general overview", leaves less to reject, and the area split comes for free. Sitelinks are still stored and used for difficulty.

## The card

### How a card looks in the game

```
 In hand (guessing)          After placing
┌──────────────────┐       ┌──────────────────┐
│  [image 4:3]     │       │  [image 4:3]     │
│                  │       │  18 June 1815    │
│ Battle of        │       │ Battle of        │
│ Waterloo         │       │ Waterloo         │
│                  │       │ final defeat of  │
│                  │       │ Napoleon …       │
│ © author, licence│       │ © author, licence│
└──────────────────┘       └──────────────────┘
```

The text is hidden while guessing, since it often states the year. After placing, the card shows the opening paragraph of its Wikipedia article (or Wikidata's short description when there is none) and a "Read more on Wikipedia" link.

### Table `cards`

| Column                     | Type                          | Example                                                     | Notes                                                                                                                                                                                                                                                                         |
| -------------------------- | ----------------------------- | ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                       | text (uuid)                   |                                                             | primary key                                                                                                                                                                                                                                                                   |
| `title`                    | text                          | "Battle of Waterloo"                                        | text on the card; default from the template in `card-title-templates.ts`, overridden in review where the template reads badly                                                                                                                                                 |
| `description`              | text, nullable                | "1815 battle of the Waterloo campaign"                      | Wikidata's one-line description; shown after placing only when there is no `summary`                                                                                                                                                                                          |
| `summary`                  | text, nullable                | "The Battle of Waterloo was fought on Sunday 18 June 1815…" | first paragraph of the Wikipedia article (`wikipedia_title`), shown after placing with a "Read more on Wikipedia" link. For founding and invention cards it describes the subject in general (the country, the sport), not the event; more specific articles can be set later |
| `year`                     | integer                       | 1815                                                        | historical numbering: negative is BCE, no year 0 (as `TimelineDate`)                                                                                                                                                                                                          |
| `month`                    | integer, nullable             | 6                                                           | present from month precision                                                                                                                                                                                                                                                  |
| `day`                      | integer, nullable             | 18                                                          | present at day precision                                                                                                                                                                                                                                                      |
| `precision`                | text enum                     | `day`                                                       | `DatePrecision` from `src/types.ts`                                                                                                                                                                                                                                           |
| `approximate`              | integer (boolean)             | 0                                                           | shows "c."                                                                                                                                                                                                                                                                    |
| `area`                     | text enum                     | `history`                                                   | see [Areas](#areas)                                                                                                                                                                                                                                                           |
| `sitelinks`                | integer                       | 180                                                         | how well known; difficulty tiers are computed from it later                                                                                                                                                                                                                   |
| `wikidata_item`            | text                          | `Q48314`                                                    |                                                                                                                                                                                                                                                                               |
| `date_source`              | text (JSON)                   | `{"type":"item","property":"P585"}`                         | `CardDateSource`; with `wikidata_item` a unique key, so a re-import updates instead of duplicating                                                                                                                                                                            |
| `wikipedia_title`          | text, nullable                | `Battle_of_Waterloo`                                        | "Read more" link                                                                                                                                                                                                                                                              |
| `image_id`                 | text, nullable                |                                                             | → `images.id`; every card in the bank has one                                                                                                                                                                                                                                 |
| `retired_at`               | integer (timestamp), nullable |                                                             | set when the card leaves the bank; the generator skips retired cards                                                                                                                                                                                                          |
| `created_at`, `updated_at` | integer (timestamp)           |                                                             |                                                                                                                                                                                                                                                                               |

This matches the `TimelineCard` type in `src/types.ts` except `tags`, which become `area` for now, and the added `wikipedia_title`.

### Table `images`

| Column         | Type        | Notes                                                   |
| -------------- | ----------- | ------------------------------------------------------- |
| `id`           | text (uuid) | primary key                                             |
| `data`         | blob        | WebP, 640×480 (`cardImageSize`), quality 80             |
| `author`       | text        | from Commons metadata, HTML stripped                    |
| `license`      | text        | short name, e.g. "CC BY-SA 4.0", "Public domain"        |
| `source_url`   | text        | the file's Commons page                                 |
| `commons_file` | text        | file name on Commons, so the image can be fetched again |

Images live in their own table so an image can be replaced without touching its card.

### Date precision

- The fetch always takes the finest date Wikidata has for the chosen date source; day precision is preferred where it exists.
- Year or finer is the norm. Coarser dates (decade, century, millennium, deep time) are allowed for a **small share of the bank, at most ~10 %**, so that antiquity and prehistory are represented.
- Approximate dates ("c. 2560 BC") are allowed at any precision and shown with "c.".
- Two cards whose date uncertainty overlaps count as correct in either order (as in [docs/spec.md](spec.md#card-bank)), which covers coarse dates in play.

### Areas

Taken from the Vital articles level 4 sections:

`history`, `people`, `arts`, `philosophy-religion`, `society` (politics, law, economy), `science` (physical and biological sciences, health, mathematics), `technology`, `geography` (founding of cities and states), `everyday-life` (sport, games, recreation).

## Where images are stored

**Decision: card images are stored in Turso for now**, as blobs in the `images` table, and served through a route (e.g. `/api/images/[id]`) with `Cache-Control: public, max-age=31536000, immutable`, so Vercel's CDN caches each image after the first request and the database is rarely hit.

Why: the bank is small, about 2,000 images × ~50 KB ≈ 100 MB, which fits the Turso free tier comfortably, keeps one service and one backup, and matches the earlier decision in [docs/spec.md](spec.md#card-bank) ("Turso + Drizzle for all data, card images included").

**Known limit and migration path.** Storing binary files in a relational database is fine at this size, but best practice once the volume grows (many more cards, larger images, user uploads) is an object store such as **Vercel Blob**. We are prepared for that migration:

- the app never reads `images.data` directly; it gets an image URL from one helper (`getCardImageUrl(imageId)`) and the serving route;
- image metadata (author, licence, source, Commons file) is separate from the bytes;
- migrating means: add a `blob_url` column, upload the existing blobs to Vercel Blob in a one-off script, switch the helper to return `blob_url`, then drop `data`. Cards, puzzles and snapshots keep referencing `images.id` and do not change.

## What goes into git

Not the database and not image files. Git holds what the bank is rebuilt from:

```
data/cards.json          approved cards: Wikidata item, date source, final title, area, Commons file
data/rejected.json       rejected Wikidata items with a short reason, so a re-fetch skips them
scripts/cards-fetch.ts   Vital articles + Wikidata → data/candidates.json (git-ignored)
scripts/cards-import.ts  data/cards.json → download images → database
src/database/schema/     cards and images tables, with Drizzle migrations
```

Images stay out of git: ~100 MB of binary files would bloat the repository, and they can always be downloaded again from Commons by `commons_file`.

## Pipeline

1. **Fetch candidates** (`pnpm cards:fetch`)
   1. Read the Vital articles level 4 section pages through the MediaWiki API and collect article titles per area.
   2. Map titles to Wikidata items in batches of 50 through `prop=pageprops` (`wikibase_item`).
   3. Query Wikidata in batches (`VALUES ?item { … }`) for each item's dates, English label and description, image (`P18`) and sitelinks, using the date sources in `src/wikidata/date-sources.ts`.
   4. Pick one date per item by a priority per kind of item (event: point in time or start; person: birth, or start of the most notable position for rulers; work: publication or inception; invention or discovery: discovery; organisation or city: inception).
   5. Drop items without a date, without an image, or already in `data/rejected.json`. Keep coarse-precision items but mark them, so review can hold them to the ~10 % share.
   6. Write `data/candidates.json`, sorted by area, then sitelinks.
2. **Review**: candidates are reviewed in batches per area. The builder goes through each batch and proposes rejections with reasons and title rewrites; the team approves or changes the proposal in conversation. After approval, rejections go to `data/rejected.json` and approved cards, with their final titles, to `data/cards.json`, committed per area so each area is one reviewable change. No separate review tool is built. Review continues until ~2,000 cards are approved with a reasonable spread over areas and eras.
3. **Import** (`pnpm cards:import`)
   1. For each approved card, download the Commons thumbnail at a standard width (≥ 640 px), at most 2 at a time, honouring `Retry-After`.
   2. Read credit through the Commons API (`imageinfo`, `extmetadata`: `Artist`, `LicenseShortName`); skip and report files without a free licence. A missing or unknown author is accepted for public-domain files and credited as "Unknown author", always with the source link (_our call_).
   3. Crop to 4:3 toward the most detailed region and resize to 640×480 WebP at quality 80 (`sharp`, `position: 'attention'`).
   4. Upsert the image and the card, keyed by `wikidata_item` + `date_source`. The card `id` is a deterministic UUID (v5) of that key, so ids stay the same across rebuilds into a fresh database (_our call_).
   5. Never delete or retire cards. The database is the source of truth once a card is in it (see [admin-cards-design.md](admin-cards-design.md#source-of-truth)): the import only inserts new cards and refreshes the Wikidata fields (date, description, sitelinks) and the Wikipedia lead (`summary`, fetched through the TextExtracts API, 20 articles per request) of existing ones; a lead Wikipedia does not return keeps the stored one; title, area, image and retirement belong to the admin.
   6. Print a summary: inserted, updated, unchanged, skipped with reasons.

The same import runs against a local SQLite file (`TURSO_DATABASE_URL=file:local.db`) for development and against Turso for production.

## Left to the builder

- How to share the parsing in `src/wikidata/catalogue.ts` (date parsing, BCE conversion, merging duplicate rows) between the Next.js app and the scripts: e.g. move the pure functions into a module without `server-only` and `'use cache'`, and keep the cached wrapper in the app.
- Which level-4 section pages to read (the API lists renamed duplicates and archive pages) and how to handle articles that are not dated facts (concepts like "Democracy").
- The exact date-priority rules per kind of item, the per-area quotas, and how to keep eras balanced; level 5 (~50,000 topics) can top up areas that run short.
- How to run the scripts (`tsx` or Node's TypeScript support) and the `package.json` script names.
- The serving route and the `getCardImageUrl` helper.
