import { and, desc, eq, isNotNull, sql } from 'drizzle-orm';

import { playerGameEvents, playerGames, puzzles } from '@/database/schema';
import type { AppDatabase } from '@/database/test-database';

import type { PlayedGame } from './types';

type DatabaseExecutor = Pick<AppDatabase, 'select'>;

/** Counts a game's placement attempts and, among them, the wrong ones. */
export const placementTally = {
	moves: sql<number>`count(${playerGameEvents.id})`,
	mistakes: sql<number>`coalesce(sum(case when ${playerGameEvents.isCorrect} = 0 then 1 else 0 end), 0)`
};

/** Matches the placement attempts that belong to a game. */
export const placementAttemptOfGame = and(
	eq(playerGameEvents.gameId, playerGames.id),
	eq(playerGameEvents.type, 'placement_attempted')
);

/** The name of a puzzle as the player sees it: its kind, then its theme. */
export function formatPuzzleName(kind: 'daily' | 'weekly', themeLabel: string) {
	return `${kind === 'weekly' ? 'Weekly' : 'Daily'} · ${themeLabel}`;
}

/** Every game the player started, newest first, dated by the day it started. */
export async function getPlayedGamesFromDatabase(
	database: DatabaseExecutor,
	playerId: string
): Promise<PlayedGame[]> {
	const games = await database
		.select({
			date: playerGames.startedAt,
			kind: puzzles.kind,
			themeLabel: puzzles.themeLabel,
			...placementTally
		})
		.from(playerGames)
		.innerJoin(puzzles, eq(playerGames.puzzleId, puzzles.id))
		.leftJoin(playerGameEvents, placementAttemptOfGame)
		.where(
			and(eq(playerGames.playerId, playerId), isNotNull(playerGames.startedAt))
		)
		.groupBy(
			playerGames.id,
			playerGames.startedAt,
			puzzles.kind,
			puzzles.themeLabel
		)
		.orderBy(desc(playerGames.startedAt), desc(playerGames.id));

	return games.map(game => {
		if (!game.date) {
			throw new Error('Played games must have a start date.');
		}
		return {
			date: game.date.toISOString().slice(0, 10),
			puzzle: formatPuzzleName(game.kind, game.themeLabel),
			moves: game.moves,
			mistakes: game.mistakes
		};
	});
}
