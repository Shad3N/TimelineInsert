import { getPlayer } from '@/auth/session';
import { database } from '@/database/client';

import { loadGameFromDatabase } from './persistence';
import type { GameKind } from './types';

/** Loads the currently published puzzle and any saved progress for this player. */
export async function loadGame(kind: Exclude<GameKind, 'archive'>, now: Date) {
	return await loadGameFromDatabase(database, kind, await getPlayer(), now);
}
