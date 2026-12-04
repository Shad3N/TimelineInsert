import type { TimelineCardImage, TimelineDate, TopicTag, UUID } from '@/types';

import type { Era } from './eras';

/** A card as the player sees it before placing it: no date, no description. */
export type HandCard = { id: UUID; title: string; image: TimelineCardImage };

/** A card on the timeline, its date revealed. */
export type TimelineEntry = HandCard & { date: TimelineDate };

/** The judgement of one placement, with the date the card turned out to have. */
export type PlacementOutcome =
	| { type: 'correct'; cardId: UUID; gapIndex: number; date: TimelineDate }
	| {
			type: 'incorrect';
			cardId: UUID;
			gapIndex: number;
			correctGapIndex: number;
			date: TimelineDate;
	  };

export type GameState = {
	puzzleId: UUID;
	theme: TopicTag;
	/** The era every card of the puzzle belongs to, or 'mixed' when it spans several. */
	era: Era | 'mixed';
	/** Whether cards are compared by year alone instead of the full date. */
	yearOnly: boolean;
	/** The anchor card first, then every placed card, in time order. */
	timeline: TimelineEntry[];
	/** Face-down cards still in the hand. */
	handCount: number;
	/** The card flipped but not yet placed. */
	revealedCard: HandCard | null;
	placements: PlacementOutcome[];
	finished: boolean;
};

/** The finished timeline in time order, each card with the outcome of its placement; the anchor has none. */
export type GameSummary = {
	timeline: (TimelineEntry & { outcome: PlacementOutcome | null })[];
	placements: PlacementOutcome[];
};
