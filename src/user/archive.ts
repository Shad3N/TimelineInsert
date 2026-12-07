import { and, desc, eq, isNotNull, sql } from 'drizzle-orm';

import { playerGameEvents, playerGames, puzzles } from '@/database/schema';
import type { AppDatabase } from '@/database/test-database';

import type { PlayedGame } from './types';

type DatabaseExecutor = Pick<AppDatabase, 'select'>;

export async function getArchiveGamesFromDatabase(
	database: DatabaseExecutor,
	playerId: string
): Promise<PlayedGame[]> {
	const games = await database
		.select({
			date: puzzles.opensAt,
			kind: puzzles.kind,
			themeLabel: puzzles.themeLabel,
			moves: sql<number>`count(${playerGameEvents.id})`,
			mistakes: sql<number>`coalesce(sum(case when ${playerGameEvents.isCorrect} = 0 then 1 else 0 end), 0)`
		})
		.from(playerGames)
		.innerJoin(puzzles, eq(playerGames.puzzleId, puzzles.id))
		.leftJoin(
			playerGameEvents,
			and(
				eq(playerGameEvents.gameId, playerGames.id),
				eq(playerGameEvents.type, 'placement_attempted')
			)
		)
		.where(
			and(eq(playerGames.playerId, playerId), isNotNull(playerGames.startedAt))
		)
		.groupBy(playerGames.id, puzzles.opensAt, puzzles.kind, puzzles.themeLabel)
		.orderBy(
			desc(puzzles.opensAt),
			desc(playerGames.startedAt),
			desc(playerGames.id)
		);

	return games.map(game => ({
		date: game.date.toISOString().slice(0, 10),
		puzzle: `${game.kind === 'weekly' ? 'Weekly' : 'Daily'} · ${game.themeLabel}`,
		moves: game.moves,
		mistakes: game.mistakes
	}));
}
