'use server';

import type { UUID } from '@/types';

import { openPlayerStore } from './game-server';
import * as mockGame from './mock-game';

export async function revealCard(puzzleId: UUID) {
	// TODO(backend): Draw the next card of the player's hand and save it as the
	//   drawn card with the time it was drawn, which the speed bonus counts
	//   from; save the start time when it is the first draw. Refuse while a
	//   card is held.
	return await mockGame.revealCard(puzzleId, await openPlayerStore());
}

export async function previewNextCard(puzzleId: UUID) {
	// TODO(backend): Serve the title and image of the player's next undrawn
	//   card, never its date or year; do not save it as drawn. Serve null when
	//   the hand is empty.
	return await mockGame.previewNextCard(puzzleId, await openPlayerStore());
}

export async function placeCard(
	puzzleId: UUID,
	cardId: UUID,
	gapIndex: number
) {
	// TODO(backend): Judge the placement and save the move: card, gap, result
	//   and time. Save the per-card tries, the blocked gaps and the finish time
	//   when the last card lands. Refuse a gap that already failed.
	return await mockGame.placeCard(
		puzzleId,
		cardId,
		gapIndex,
		await openPlayerStore()
	);
}

export async function getEndScreenStats(puzzleId: UUID) {
	// TODO(backend): Work out the player's score (3, 2 or 1 points by the try a
	//   card was placed on, minus 1 per mistake up to 3 per card, a time bonus,
	//   and half the timeline size rounded up per card), accuracy, time and
	//   tries per card from the saved moves, and load the stats of all players
	//   of the puzzle: score counts, durations, medians, bests and per-card
	//   difficulty.
	return await mockGame.getEndScreenStats(puzzleId, await openPlayerStore());
}
