'use client';

import { useOptimistic, useState, useTransition } from 'react';

import type { TimelineDate } from '@/types';

import * as gameActions from './mock-game';
import type { GameState, HandCard, TimelineEntry } from './types';

/** A timeline card whose date the server has not revealed yet. */
type PendingEntry = HandCard & { date?: TimelineDate };

/** The game as shown while a server call is in flight. */
type DisplayedGameState = Omit<GameState, 'timeline' | 'revealedCard'> & {
	timeline: (TimelineEntry | PendingEntry)[];
	/** `'pending'` while the card is flipping and its face has not arrived. */
	revealedCard: HandCard | 'pending' | null;
};

type GameAction = { type: 'reveal' } | { type: 'place'; gapIndex: number };

function applyOptimistically(
	state: DisplayedGameState,
	action: GameAction
): DisplayedGameState {
	if (action.type === 'reveal') {
		return {
			...state,
			handCount: state.handCount - 1,
			revealedCard: 'pending'
		};
	}
	if (typeof state.revealedCard !== 'object' || state.revealedCard === null) {
		return state;
	}
	return {
		...state,
		timeline: state.timeline.toSpliced(action.gapIndex, 0, state.revealedCard),
		revealedCard: null
	};
}

export function useGame(initialState: GameState) {
	const [state, setState] = useState(initialState);
	const [displayedState, applyAction] = useOptimistic(
		state,
		applyOptimistically
	);
	const [isPending, startTransition] = useTransition();

	function revealCard() {
		startTransition(async () => {
			applyAction({ type: 'reveal' });
			const revealedCard = await gameActions.revealCard(state.puzzleId);
			startTransition(() =>
				setState(current => ({
					...current,
					handCount: current.handCount - 1,
					revealedCard
				}))
			);
		});
	}

	function placeCard(gapIndex: number) {
		const { revealedCard } = state;
		if (!revealedCard) return;
		startTransition(async () => {
			applyAction({ type: 'place', gapIndex });
			const outcome = await gameActions.placeCard(
				state.puzzleId,
				revealedCard.id,
				gapIndex
			);
			const finalGapIndex =
				outcome.type === 'correct' ? outcome.gapIndex : outcome.correctGapIndex;
			startTransition(() =>
				setState(current => ({
					...current,
					timeline: current.timeline.toSpliced(finalGapIndex, 0, {
						...revealedCard,
						date: outcome.date
					}),
					revealedCard: null,
					placements: [...current.placements, outcome],
					finished: current.handCount === 0
				}))
			);
		});
	}

	return { state: displayedState, revealCard, placeCard, isPending };
}
