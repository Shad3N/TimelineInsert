import { sql } from 'drizzle-orm';

import { playerGames, puzzles } from '@/database/schema';

/**
 * Tells whether a game was finished once its puzzle had closed, which makes it a game played from the archive.
 * It reads `player_games` joined to its `puzzles` row, and is false for a game still running.
 */
export const isArchiveGame =
	sql<boolean>`coalesce(${playerGames.finishedAt} >= ${puzzles.closesAt}, false)`.mapWith(
		Boolean
	);
