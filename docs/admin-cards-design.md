# Card admin: design

Status: implemented on `feat/admin-cards`. Builds on [card-bank-design.md](card-bank-design.md).

## Intent

The team decided that an admin is an ordinary user with an extra section for managing events (cards), editing the pre-generated daily challenges and managing players. Another team member owns the admin interface as a whole. This work is a **demo of the card management part**: what it could look like and how it should work, built with the practices taught in the course, so that:

- the card bank (~1,230 cards) can be checked and corrected comfortably, with images;
- the owner of the admin interface gets a working reference to build on.

## Goals

- Managing the cards in the database (read, update, delete; no create):
  - **Read:** a filterable, sortable, paged list, and a detail of each card shown as in the game.
  - **Update:** title, area and image of a card.
  - **Delete:** retire a card, and restore it. There are no puzzle tables yet, so retiring checks no references; a `TODO` marks where a check against scheduled puzzles goes (_our call_).
- The database is the source of truth for cards from now on (see [Source of truth](#source-of-truth)).
- Built the way the course teaches (see [Course practices](#course-practices)).
- Works the same on a local database and on Turso behind Vercel.

## Non-goals

- Login and the admin role. The pages have no login in this demo and are marked as such; real protection belongs to whoever builds authentication and the admin interface.
- Uploading own images. An image is always a Wikimedia Commons file.
- Hand-made cards without a Wikidata item (decided by the team; every card is a Wikidata fact).
- Admin of daily challenges and players.
- Bulk import from an uploaded file.
- Adding cards in the panel (new cards come through the script and the import).

## Anti-goals

The demo fails, even if it works, if:

- an edit made in the panel is silently undone by the next import;
- a card can be saved with a title, area or date the game cannot show;
- a card is deleted while puzzles may reference it;
- the list becomes slow or loads all cards and images into the browser.

## Constraints

- Stack: Next.js 16 (App Router, Cache Components, React Compiler), React 19, TypeScript, Tailwind 4, Drizzle ORM on Turso/libSQL, pnpm.
- `AGENTS.md`: read the relevant guide in `node_modules/next/dist/docs/` before writing Next.js code; `params` and `searchParams` are promises.
- Images: 640×480 WebP, downloaded following Wikimedia's rules (`fetchWithRetry`, `fetchCommonsImage`, `toCardWebp` from the card bank).
- English UI, phone and desktop.
- Free tiers only; Vercel request bodies ≤ ~4.5 MB.

## Approaches

| Approach                                  | Trade-off                                                                                                                                                                                                                           |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A. The database is the truth** (picked) | Panel edits go straight to the database through server actions. Works on Vercel and Turso, as a real admin will. The import becomes a seed that never overwrites admin decisions. Decisions are no longer reviewed as files in git. |
| B. The files in `data/` stay the truth    | Server actions write `data/*.json` and the database. Decisions stay reviewable in git, but it works only locally (Vercel cannot write files), so it is a poor model for the real admin.                                             |

**Picked: A**, because the panel should behave as the real admin will, on the real hosting.

## Access in the demo

Decided by the user: the panel is **off unless an environment flag turns it on**.

- `ADMIN_DEMO_ENABLED=true` turns the panel on. It is set in the local `.env` and documented in `.env.example`; it is not set on Vercel until authentication exists.
- When the flag is not `true`, every `/admin/cards` page answers a real 404 from `src/proxy.ts` (matcher `/admin/cards/:path*`, so other `/admin` pages of the team are not affected), the card admin layout renders the not-found page as a second line of defence, and every card server action refuses before doing anything. The action check lives in one helper, `assertAdminDemoEnabled()`, so the later admin check replaces it in one place.

## Source of truth

- `data/cards.json` is only the **initial seed** of the bank.
- After that, the database is the truth. The import (`pnpm cards:import`) changes as follows:
  - **Inserts** cards from the file that are not in the database.
  - **Refreshes only Wikidata- and Wikipedia-owned fields** of existing cards: date (`year`, `month`, `day`, `precision`, `approximate`), `description`, `sitelinks`, and the Wikipedia lead `summary`.
  - **Never changes admin-owned fields** of an existing card: `title`, `area`, `image_id`, `retired_at`.
  - **No longer retires** cards that are missing from the file. Retiring is an admin action only.
  - Keeps the summary (inserted, updated, unchanged, skipped).
- `data/rejected.json` and `data/review/*.json` stay as the history of the first review.
- Accepted consequence: admin decisions live only in the database. A rebuild of a fresh database from `data/cards.json` does not contain them; backups are the database's own (Turso). No database → file export is built (_our call_).

## Screens

All pages live under `src/app/admin/cards/`, inside a route group with an admin layout (header with "Admin · demo, no login" marker and a link back to the game).

### List: `/admin/cards`

```
/admin/cards
┌───────────────────────────────────────────────────────┐
│ Search [________]  Area [History ▾]  Era [Any ▾]       │
│ Status [Active ▾]  Sort [Sitelinks ▾]                  │
├──────┬──────────────────────────┬──────────┬──────┬───┤
│ img  │ Title                    │ Date     │ Area │ … │
│ [▒▒] │ Battle of Marathon       │ 490 BC   │ hist │ ✎ │
│ [▒▒] │ Leonardo da Vinci is born│15 Apr 1452│peop │ ✎ │
├──────┴──────────────────────────┴──────────┴──────┴───┤
│                 ‹ 1 2 3 … 50 ›   25 / page             │
└───────────────────────────────────────────────────────┘
```

- **Eras and dates** (_our call_): `feat/game-components` (the game UI) is not merged, so the panel does not import from it. Era boundaries and the date formatter live in a small shared module `src/card-bank/format.ts`: `eraOf(year)` with the boundaries below, and `formatCardDate(date)` that follows the game card's style (`490 BCE`, `c.` for approximate, coarse precisions as `5th century BCE`, `1450s`, `1.9 million years ago`) and adds day and month when known (`15 April 1452`). The game team can adopt or replace it; reconciling the two is a follow-up.
- **Filters in the URL** (`searchParams`): `q` (title contains, case-insensitive), `area`, `era` (`ancient` < 500, `medieval` < 1500, `early-modern` < 1800, `modern` < 1946, `contemporary`, matching `Era` in the game code), `status` (`active` default, `retired`, `all`), `sort` (`sitelinks` default desc, `date`, `title`, `updated`), `page`.
- **Paging on the server:** 25 rows a page, `LIMIT`/`OFFSET` in the query, plus a total count.
- Each row: thumbnail (`getCardImageUrl`, lazy), title, date formatted for the game, area, sitelinks, a "retired" badge, link to the detail.
- Changing a filter updates the URL (client component with `useRouter`/`useSearchParams`, debounced search); the table itself is a server component.
- `loading.tsx` / `Suspense` around the table, so filters stay usable while results stream.
- Empty state when nothing matches.

### Detail and edit: `/admin/cards/[id]`

- Left: the card as the player sees it after placing (image, date, title, Wikipedia lead or description, "Read more on Wikipedia" link, image credit), drawn with `PaperCard`, a lookalike of the game card rather than the game's own component (_our call_, see Eras and dates).
- Right: the edit form:
  - **title:** required, 1–120 characters, trimmed;
  - **area:** one of `areas`;
  - **image:** a Commons file name; changing it downloads and converts the new file on save.
- Read-only facts: Wikidata item (link), date source, date, sitelinks, Wikipedia link, created/updated time.
- Actions: **Save**, **Retire** / **Restore** (with a confirmation dialog), **Back to list** keeping the list's filters.
- `notFound()` for an unknown id or a malformed id.

### No create form

Decided by the user: the panel does not add cards. New cards come the way the bank was built: a script fetches candidates, they are reviewed, approved cards go into a JSON file (`data/cards.json`), and `pnpm cards:import` inserts them. Adding a create form later can reuse the same operations.

## Server side

- **Reads:** server components query Drizzle directly (no API route for the panel's own data). Query functions live in `src/admin/cards/queries.ts`.
- **Writes:** server actions in `src/admin/cards/actions.ts`, one per operation: `updateCard`, `retireCard`, `restoreCard`. Each:
  - validates its input with a zod schema shared with the form;
  - re-reads what it needs from the database instead of trusting the client (e.g. the card exists, the fact is not in the bank yet);
  - returns a typed result (`{ ok: true }` or `{ ok: false, fieldErrors | message }`) instead of throwing to the user;
  - calls `revalidatePath` (or cache tags) for the list and the detail;
  - starts with `assertAdminDemoEnabled()` (see [Access in the demo](#access-in-the-demo)), the place where the real admin check will go.
- **Image change** reuses `fetchCommonsImage`, `fetchWithRetry` and `toCardWebp`. These move from `scripts/card-bank/` to a module importable by the app (e.g. `src/card-bank/commons/`), without `server-only` issues for the scripts. An image already stored with the same `commons_file` is reused.

## Course practices

| Practice (lecture)                                                         | Where                                                                     |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Server components read data, client components only where interactive (L8) | list table and detail are server components; filters and forms are client |
| `params` / `searchParams` as promises, `notFound()` (L7)                   | list filters, detail page                                                 |
| `loading.tsx`, `Suspense`, streaming (L8)                                  | list and detail                                                           |
| Server actions with zod validation, revalidation (L9)                      | all writes                                                                |
| React Hook Form + zod resolver, controlled ink inputs (L6)                 | edit form                                                                 |
| Drizzle queries, migrations (L9)                                           | queries, any schema change                                                |
| Metadata (L7)                                                              | page titles, `noindex` on admin pages                                     |
| Colocation and route groups (L7)                                           | `src/app/(admin)/admin/cards/…`                                           |

TanStack Table (L5) is not used: sorting, filtering and paging run on the server, which is the better fit for a growing bank; the table renders with `InkTable`.

## UI kit

The panel uses the team's ink components from `feat/components` (`InkTable`, `InkInput`, `InkSelect`, `InkTextarea`, `InkDialog`, `PaperCard`, `FillButton`, `SlipButton`, `InkToast`). That branch is not merged yet, so `feat/admin-cards` is based on `feat/card-bank` with `feat/components` merged in.

## Testing

- Unit tests (vitest) for: the zod schemas, the filter-parsing of `searchParams`, the era boundaries, the date formatting, the import's seed behaviour (admin fields untouched, nothing retired), and each server action against `createTestDatabase()` with Wikimedia calls faked.
- A short manual check in the browser: filter, page, edit a title, retire and restore.

## Left to the builder

- Exact component split of the pages and the filter bar.
- Debounce time of the search box.
- Whether revalidation uses paths or cache tags.
- Visual details within the ink style.
