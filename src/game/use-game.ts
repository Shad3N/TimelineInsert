'use client';

import {
	useEffect,
	useEffectEvent,
	useOptimistic,
	useState,
	useTransition
} from 'react';

import type { TimelineCardImage, TimelineDate } from '@/types';

import type { GameActions, GameState, HandCard, TimelineEntry } from './types';

/** A timeline card whose date the server has not revealed yet. */
type PendingEntry = HandCard & { date?: TimelineDate };

/** The game as shown while a server call is in flight. */
type DisplayedGameState = Omit<GameState, 'timeline' | 'revealedCard'> & {
	timeline: (TimelineEntry | PendingEntry)[];
	/** `'pending'` while the card is flipping and its face has not arrived. */
	revealedCard: HandCard | 'pending' | null;
};

type Rejection = { card: PendingEntry; gapIndex: number };

type GameAction = { type: 'reveal' } | { type: 'place'; gapIndex: number };

function nextFrame() {
	// oxlint-disable-next-line promise/avoid-new
	return new Promise(resolve => requestAnimationFrame(resolve));
}

/** Loads an image into the browser cache and decodes it. */
async function decodeImage(source: string) {
	const image = new Image();
	image.src = source;
	await image.decode().catch(() => undefined);
}

function applyOptimistically(
	state: DisplayedGameState,
	action: GameAction,
	preloadedCard?: HandCard
): DisplayedGameState {
	if (action.type === 'reveal') {
		return {
			...state,
			handCount: state.handCount - 1,
			revealedCard: preloadedCard ?? 'pending'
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

export function useGame(
	initialState: GameState,
	gameActions: GameActions,
	getImageSource: (image: TimelineCardImage) => string
) {
	const [state, setState] = useState(initialState);
	/** The next card to be dealt, with its image already loaded, shown at once when it is revealed. */
	const [preloadedCard, setPreloadedCard] = useState<HandCard>();
	const nextCard = state.timeline.some(({ id }) => id === preloadedCard?.id)
		? undefined
		: preloadedCard;
	const [displayedState, applyAction] = useOptimistic(
		state,
		(current: DisplayedGameState, action: GameAction) =>
			applyOptimistically(current, action, nextCard)
	);
	const [isPending, startTransition] = useTransition();
	const [rejection, setRejection] = useState<Rejection>();
	const [settledPlacementCount, setSettledPlacementCount] = useState(
		initialState.placements.length
	);

	/** Fetches the title and image of the next card, and loads its image, in the background. */
	const loadNextCard = useEffectEvent(async () => {
		if (state.revealedCard !== null || rejection || state.handCount === 0)
			return;
		const card = await gameActions.previewNextCard(state.puzzleId);
		if (card) await decodeImage(getImageSource(card.image));
		return card;
	});

	useEffect(() => {
		let isCurrent = true;
		void loadNextCard().then(
			card => isCurrent && card && setPreloadedCard(card)
		);
		return () => {
			isCurrent = false;
		};
	}, [state.placements.length]);

	/** Hands the rejected card back as the revealed card once its rejection has played out. */
	function settleRejection() {
		if (!rejection) return;
		setState(current => ({ ...current, revealedCard: rejection.card }));
		setRejection(undefined);
		settlePlacement();
	}

	/** Marks the oldest judged placement as played out on the timeline; a rejected one settles through `settleRejection`. */
	function settlePlacement() {
		setSettledPlacementCount(count => count + 1);
	}

	function revealCard() {
		startTransition(async () => {
			applyAction({ type: 'reveal' });
			const result = await gameActions.revealCard(state.puzzleId);
			if (result.type === 'refused') return;
			startTransition(() => {
				setState(current => ({
					...current,
					handCount: current.handCount - 1,
					revealedCard: result.card,
					startedAt: result.startedAt
				}));
				setPreloadedCard(undefined);
			});
		});
	}

	/**
	 * Sends the placement to the server at once. The card joins the timeline once `landed` has
	 * settled, and the verdict shows a frame after that, so the card is seen pending first.
	 */
	function placeCard(
		gapIndex: number,
		landed: PromiseLike<unknown> = Promise.resolve()
	) {
		const { revealedCard } = displayedState;
		if (typeof revealedCard !== 'object' || revealedCard === null) return;
		const request = gameActions.placeCard(
			state.puzzleId,
			revealedCard.id,
			gapIndex
		);
		startTransition(async () => {
			await landed;
			startTransition(() => applyAction({ type: 'place', gapIndex }));
			await nextFrame();
			const result = await request;
			if (result.type === 'refused') return;
			const { outcome, blockedGapIndices, finishedAt } = result;
			startTransition(() => {
				if (outcome.type === 'incorrect')
					setRejection({ card: revealedCard, gapIndex });
				setState(current => ({
					...current,
					timeline:
						outcome.type === 'correct'
							? current.timeline.toSpliced(gapIndex, 0, {
									...revealedCard,
									date: outcome.date
								})
							: current.timeline,
					revealedCard: null,
					blockedGapIndices,
					placements: [...current.placements, outcome],
					scoreBreakdown: outcome.scoreBreakdown,
					finished: finishedAt !== null,
					finishedAt
				}));
			});
		});
	}

	const timeline = rejection
		? displayedState.timeline.toSpliced(rejection.gapIndex, 0, rejection.card)
		: displayedState.timeline;

	const settledPlacements = state.placements.slice(0, settledPlacementCount);
	const isCardUndecided =
		state.revealedCard !== null || displayedState.revealedCard !== null;

	return {
		state: { ...displayedState, timeline },
		settledPlacements,
		/** The breakdown of the settled placements, so the score changes only once the timeline has shown the verdict. */
		settledScoreBreakdown:
			settledPlacements.at(-1)?.scoreBreakdown ?? initialState.scoreBreakdown,
		/** Cards still held or awaiting their verdict on the timeline. */
		undecidedCardCount:
			state.placements.length -
			settledPlacementCount +
			(isCardUndecided ? 1 : 0),
		revealCard,
		placeCard,
		settleRejection,
		settlePlacement,
		isRejecting: rejection !== undefined,
		rejectedCardId: rejection?.card.id,
		isPending
	};
}
