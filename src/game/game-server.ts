import { cookies } from 'next/headers';

import type { UUID } from '@/types';

import {
	createGameStore,
	type GameStore,
	getUserGame,
	mockPuzzleIdByEra
} from './mock-game';
import type { GameKind } from './types';

const visitorCookieName = 'visitorId';
const serverDelayMilliseconds = 500;

// TODO(backend): Replace with the puzzle schedule: the daily puzzle of today and the weekly puzzle of this week, loaded from the database.
const puzzleIdByKind: Record<Exclude<GameKind, 'archive'>, UUID> = {
	daily: mockPuzzleIdByEra.medieval,
	weekly: mockPuzzleIdByEra['early-modern']
};

// TODO(backend): Replace this in-memory map with the database. A cookie is only set once the player accepted it. A visitor's game must be saved there and survive a server restart: every placement with its gap, result and time, the start and finish times, the drawn card and the tries per card.
const globalForStores = globalThis as typeof globalThis & {
	gameStoreByVisitorId?: Map<string, GameStore>;
};
const storeByVisitorId = (globalForStores.gameStoreByVisitorId ??= new Map<
	string,
	GameStore
>());

function createVisitorStore() {
	return createGameStore({
		isSignedIn: false,
		delayMilliseconds: serverDelayMilliseconds
	});
}

/** The store kept under `key`, created when none exists; with `remember` false a new store is returned without being kept. */
function storeFor(key: string | undefined, remember = true) {
	const store =
		(key ? storeByVisitorId.get(key) : undefined) ?? createVisitorStore();
	if (key && remember) storeByVisitorId.set(key, store);
	return store;
}

/** The store of the visitor making the request; a visitor without one gets an empty store that is not kept, as a cookie cannot be set while a page renders. */
async function readVisitorStore() {
	return storeFor((await cookies()).get(visitorCookieName)?.value, false);
}

/** The store of the visitor making the request, created and remembered through a cookie on the first call. Given a `cookielessSessionId`, no cookie is set and the store belongs to that id alone. Only usable in server actions. */
export async function openVisitorStore(cookielessSessionId?: string) {
	if (cookielessSessionId) {
		// TODO(backend): Keep the game of a visitor without a cookie only for the lifetime of the page; it must not reach the database under a visitor.
		return storeFor(`session:${cookielessSessionId}`);
	}
	const cookieStore = await cookies();
	let visitorId = cookieStore.get(visitorCookieName)?.value;
	if (!visitorId) {
		visitorId = crypto.randomUUID();
		cookieStore.set(visitorCookieName, visitorId, {
			httpOnly: true,
			sameSite: 'lax',
			secure: process.env.NODE_ENV === 'production',
			maxAge: 60 * 60 * 24 * 365
		});
	}
	return storeFor(visitorId);
}

/** Deletes the cookie that identifies the visitor; the visitor's saved game stays unreachable from then on. Only usable in server actions. */
export async function deleteVisitorCookie() {
	(await cookies()).delete(visitorCookieName);
}

/** The puzzle of the game `kind` with the progress of the visitor making the request. */
export async function loadGame(kind: keyof typeof puzzleIdByKind) {
	// TODO(backend): Load the puzzle (theme and cards) and the visitor's saved game: placements, mistakes, start time, finish time and the drawn card.
	return await getUserGame(puzzleIdByKind[kind], await readVisitorStore());
}
