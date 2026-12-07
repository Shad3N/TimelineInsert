import { getPlayer } from '@/auth/session';
import { database } from '@/database/client';
import type { UUID } from '@/types';

import {
	loadArchiveGameFromDatabase,
	loadGameFromDatabase
} from './persistence';
import type { GameKind } from './types';

/** Loads the currently published puzzle and any saved progress for this player. */
export async function loadGame(kind: Exclude<GameKind, 'archive'>, now: Date) {
	return await loadGameFromDatabase(database, kind, await getPlayer(), now);
}

/** Loads a closed puzzle to play from the archive and any saved progress for this player. */
export async function loadArchiveGame(puzzleId: UUID, now: Date) {
	return await loadArchiveGameFromDatabase(
		database,
		puzzleId,
		await getPlayer(),
		now
	);
}
