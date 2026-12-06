'use server';

import type { UUID } from '@/types';

import { deleteVisitorCookie, openVisitorStore } from './game-server';
import * as mockGame from './mock-game';

export async function revealCard(puzzleId: UUID, cookielessSessionId?: string) {
	// TODO(backend): Draw the next card of the visitor's hand and save it as the drawn card; save the start time when it is the first draw. Refuse while a card is held.
	return await mockGame.revealCard(
		puzzleId,
		await openVisitorStore(cookielessSessionId)
	);
}

export async function previewNextCard(
	puzzleId: UUID,
	cookielessSessionId?: string
) {
	// TODO(backend): Serve the title and image of the visitor's next undrawn card, never its date or year; do not save it as drawn. Serve null when the hand is empty.
	return await mockGame.previewNextCard(
		puzzleId,
		await openVisitorStore(cookielessSessionId)
	);
}

export async function placeCard(
	puzzleId: UUID,
	cardId: UUID,
	gapIndex: number,
	cookielessSessionId?: string
) {
	// TODO(backend): Judge the placement and save the move: card, gap, result and time. Save the per-card tries, the blocked gaps and the finish time when the last card lands. Refuse a gap that already failed.
	return await mockGame.placeCard(
		puzzleId,
		cardId,
		gapIndex,
		await openVisitorStore(cookielessSessionId)
	);
}

export async function forgetVisitor() {
	await deleteVisitorCookie();
}

export async function getEndScreenStats(
	puzzleId: UUID,
	cookielessSessionId?: string
) {
	// TODO(backend): Work out the visitor's score, accuracy, time and tries per card from the saved moves, and load the stats of all players of the puzzle: score counts, durations, medians, bests and per-card difficulty.
	return await mockGame.getEndScreenStats(
		puzzleId,
		await openVisitorStore(cookielessSessionId)
	);
}
