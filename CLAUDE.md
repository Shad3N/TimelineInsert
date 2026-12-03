@AGENTS.md

# TimelineInsert

A daily quiz game in the style of Wordle. Each day every player gets the same puzzle and inserts event cards, one at a time, into the correct place on a timeline. The submitted specification in [README.md](README.md#špecifikácia) is the source of truth. The more detailed design is in [docs/spec.md](docs/spec.md#overview), with decisions D-0 to D-6; where it differs from the README, the README wins (see [docs/spec.md#conflicts-with-the-submitted-specification](docs/spec.md#conflicts-with-the-submitted-specification)). Read the relevant spec section before working on an area.

## Stack

- Next.js 16 (App Router, `src/`, Tailwind 4, React Compiler, Cache Components), React 19, TypeScript 7, pnpm only.
- Backend inside the Next.js app on Vercel Hobby.
- Turso + Drizzle for all data, card images included (D-0, D-1).
- Better Auth (D-2): guests through the anonymous plugin, email + password, Google, Discord; the owner and admin roles (D-6).
- Lint and format: `pnpm fmt-lint` (oxfmt + oxlint).

## Always true

- Free tiers only. Vercel functions take request bodies of at most ~4.5 MB, and a Hobby cron job runs at most once a day.
- Positive reinforcement and engagement apply throughout every player-facing flow.
- Today's and archived puzzles never change. Puzzles snapshot their cards (D-4), and admins act only on future days and weeks.
- Every card shows its image credit: author, licence and source.
- English only. Phone and desktop equally; card placement works by drag and drop and by tap/click.
- Still undecided, do not treat as settled:
  - scoring;
  - what happens to a wrongly placed card;
  - cards per puzzle;
  - date reveal;
  - day boundary (leaning toward local midnight);
  - the conflicts with the submitted specification.

See [docs/spec.md#open-questions](docs/spec.md#open-questions).
