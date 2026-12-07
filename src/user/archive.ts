import { and, eq, lte } from 'drizzle-orm';

import { playerGameEvents, playerGames, puzzles } from '@/database/schema';
import type { AppDatabase } from '@/database/test-database';

import {
	formatPuzzleName,
	placementAttemptOfGame,
	placementTally
} from './played-games';
import { utcDayOrdinal } from './streak';
import type { ArchivePuzzle } from './types';

type DatabaseExecutor = Pick<AppDatabase, 'select'>;

/** Each UTC date, as `YYYY-MM-DD`, that the window from `opensAt` up to `closesAt` touches. */
function windowDates(opensAt: Date, closesAt: Date) {
	const firstDay = utcDayOrdinal(opensAt);
	const lastDay = utcDayOrdinal(new Date(closesAt.getTime() - 1));
	return Array.from({ length: lastDay - firstDay + 1 }, (_, index) =>
		new Date(Date.UTC(1970, 0, 1 + firstDay + index)).toISOString().slice(0, 10)
	);
}

/**
 * Lists every published puzzle that has closed, once for each date its window covers, with the player's result where they started it.
 * Dates run newest first; on one date the daily comes before the weekly.
 */
export async function getArchivePuzzlesFromDatabase(
	database: DatabaseExecutor,
	playerId: string,
	now: Date
): Promise<ArchivePuzzle[]> {
	const rows = await database
		.select({
			puzzleId: puzzles.id,
			kind: puzzles.kind,
			themeLabel: puzzles.themeLabel,
			opensAt: puzzles.opensAt,
			closesAt: puzzles.closesAt,
			startedAt: playerGames.startedAt,
			status: playerGames.status,
			...placementTally
		})
		.from(puzzles)
		.leftJoin(
			playerGames,
			and(
				eq(playerGames.puzzleId, puzzles.id),
				eq(playerGames.playerId, playerId)
			)
		)
		.leftJoin(playerGameEvents, placementAttemptOfGame)
		.where(and(eq(puzzles.status, 'published'), lte(puzzles.closesAt, now)))
		.groupBy(puzzles.id, playerGames.id);

	return rows
		.flatMap(row =>
			windowDates(row.opensAt, row.closesAt).map(date => ({
				date,
				kind: row.kind,
				puzzleId: row.puzzleId,
				puzzle: formatPuzzleName(row.kind, row.themeLabel),
				result: row.startedAt
					? {
							moves: row.moves,
							mistakes: row.mistakes,
							isFinished: row.status === 'completed'
						}
					: null
			}))
		)
		.toSorted(
			(first, second) =>
				second.date.localeCompare(first.date) ||
				first.kind.localeCompare(second.kind)
		);
}
