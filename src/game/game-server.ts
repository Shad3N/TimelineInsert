import { getOrCreatePlayer, getPlayer } from '@/auth/session';
import type { UUID } from '@/types';

import {
	createGameStore,
	type GameStore,
	getUserGame,
	mockPuzzleIdByEra
} from './mock-game';
import type { GameKind } from './types';

const serverDelayMilliseconds = 500;

// TODO(backend): Replace with the puzzle schedule: the daily puzzle of today
//   and the weekly puzzle of this week, loaded from the database.
const puzzleIdByKind: Record<Exclude<GameKind, 'archive'>, UUID> = {
	daily: mockPuzzleIdByEra.medieval,
	weekly: mockPuzzleIdByEra['early-modern']
};

// TODO(backend): Replace this in-memory map with the database. A game must be
//   persisted per player and survive a server restart: every placement with its
//   gap, result and time, the start and finish times, the drawn card with the
//   time it was drawn, and the tries per card.
const globalForStores = globalThis as typeof globalThis & {
	gameStoreByKey?: Map<string, GameStore>;
};
const storeByKey = (globalForStores.gameStoreByKey ??= new Map<
	string,
	GameStore
>());

/** The store kept under `key`, created when none exists; with `remember` false a new store is returned without being kept. */
function storeFor(
	key: string | undefined,
	isSignedIn: boolean,
	remember = true
) {
	const store =
		(key ? storeByKey.get(key) : undefined) ??
		createGameStore({ isSignedIn, delayMilliseconds: serverDelayMilliseconds });
	store.isSignedIn = isSignedIn;
	if (key && remember) storeByKey.set(key, store);
	return store;
}

/** The store of the player making the request; a request without a session gets an empty store that is not kept. */
async function readPlayerStore() {
	const player = await getPlayer();
	return storeFor(player?.id, player ? !player.isAnonymous : false, false);
}

/** The store of the player making the request; the player's session is created on the first call, which sets a cookie. Only usable in server actions. */
export async function openPlayerStore() {
	const player = await getOrCreatePlayer();
	return storeFor(player.id, !player.isAnonymous);
}

/** The puzzle of the game `kind` with the progress of the player making the request. */
export async function loadGame(kind: keyof typeof puzzleIdByKind) {
	// TODO(backend): Load the puzzle (theme and cards) and the player's saved
	//   game: placements, mistakes, start time, finish time and the drawn card.
	return await getUserGame(puzzleIdByKind[kind], await readPlayerStore());
}
