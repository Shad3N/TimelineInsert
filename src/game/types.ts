import type { TimelineCardImage, TimelineDate, UUID } from '@/types';

import type { AchievementId } from './achievements';
import type { Era } from './eras';

export type DateComparisonMode = 'year' | 'full-date';

/** A card as the player sees it before placing it: no date, no description. */
export type HandCard = { id: UUID; title: string; image: TimelineCardImage };

/** A card on the timeline, its date revealed. */
export type TimelineEntry = HandCard & { date: TimelineDate };

/** One row of the score breakdown: how many times it applied, the points each time and their sum. */
export type ScoreLine = { count: number; pointsEach: number; subtotal: number };

/** The points the placed cards earn for the size of the timeline they joined: how many cards earned them and their sum. */
export type CardDifficultyLine = Pick<ScoreLine, 'count' | 'subtotal'>;

/** Where the score comes from. Mistakes counts only those that cost a point. */
export type ScoreBreakdown = {
	placed: ScoreLine;
	/** Each card placed correctly earns half the cards on the timeline when it was placed, rounded up. */
	cardDifficulty: CardDifficultyLine;
	mistakes: ScoreLine;
	/** Cards placed correctly at the first try within 5 seconds of their reveal. */
	fast: ScoreLine;
	/** Cards placed correctly at the first try within 3 seconds of their reveal. */
	veryFast: ScoreLine;
	total: number;
};

/** The judgement of one placement, with the date the card turned out to have and the score breakdown once it was judged. */
export type PlacementOutcome = { scoreBreakdown: ScoreBreakdown } & (
	| {
			type: 'correct';
			cardId: UUID;
			gapIndex: number;
			date: TimelineDate;
			/** Points earned by placing the card quickly: 0, 1 or 2. */
			timeBonus: 0 | 1 | 2;
	  }
	| {
			type: 'incorrect';
			cardId: UUID;
			gapIndex: number;
	  }
);

/** What the server answers to a placement: its judgement, or a refusal when the card already failed in that gap. The judgement carries the game's finish time once that placement ended it. */
export type PlacementResult =
	| {
			type: 'judged';
			outcome: PlacementOutcome;
			blockedGapIndices: number[];
			finishedAt: number | null;
	  }
	| { type: 'refused' };

/** What the server answers to a reveal: the card flipped and when the game started, or a refusal while a card is still held or returning from a rejection. */
export type RevealResult =
	| { type: 'revealed'; card: HandCard; startedAt: number }
	| { type: 'refused' };

/** How hard a puzzle is judged to be. */
export type PuzzleDifficulty = 'easy' | 'medium' | 'hard';

export type PuzzleTheme = { id: string; label: string };

export type GameState = {
	puzzleId: UUID;
	theme: PuzzleTheme;
	/** The era every card of the puzzle belongs to, or 'mixed' when it spans several. */
	era: Era | 'mixed';
	/** Derived from the least precise date among the puzzle's cards. */
	comparisonMode: DateComparisonMode;
	difficulty: PuzzleDifficulty;
	/** The anchor card first, then every placed card, in time order. */
	timeline: TimelineEntry[];
	/** Face-down cards still in the hand. */
	handCount: number;
	/** The card flipped but not yet placed. */
	revealedCard: HandCard | null;
	/** Gaps the revealed card already failed in; the server refuses it there until it is placed correctly. */
	blockedGapIndices: number[];
	placements: PlacementOutcome[];
	/** The score breakdown after the latest placement. */
	scoreBreakdown: ScoreBreakdown;
	finished: boolean;
	/** When the first card was revealed, in epoch milliseconds; null before that. */
	startedAt: number | null;
	/** When the last card was placed, in epoch milliseconds; null while the game runs. */
	finishedAt: number | null;
};

/** Which puzzle a game belongs to: the one of the day, the weekly challenge or a closed puzzle played from the archive. */
export type GameKind = 'daily' | 'weekly' | 'archive';

/** How one card went for all players: the share who placed it right at the first try and how many needed 1, 2, 3, 4 and 5 or more tries. */
export type CardDifficulty = {
	cardId: UUID;
	firstTryPercent: number;
	tryCounts: number[];
};

/** The density of the players' game durations at one duration, in players per millisecond. */
export type DurationCurvePoint = {
	durationMilliseconds: number;
	density: number;
};

/** How all players of the puzzle fared, and where the player stands among them. */
export type PlayerComparison = {
	playerCount: number;
	/** The player count at each exact score, from 0 to the puzzle's maximum score. */
	scoreCounts: number[];
	medianScore: number;
	bestScore: number;
	/** Share of players with a lower score than the player. */
	beatenScorePercent: number;
	/** Share of players slower than the player. */
	beatenTimePercent: number;
	medianDurationMilliseconds: number;
	fastestDurationMilliseconds: number;
	/** Evenly spaced points from the fastest duration to a slow one that nearly all players beat. */
	durationCurve: DurationCurvePoint[];
	/** One entry per hand card, in the order they were dealt. */
	cards: CardDifficulty[];
};

export type StreakStats = { current: number; best: number };

/** The server calls a game makes. */
export type GameActions = {
	revealCard: (puzzleId: UUID) => Promise<RevealResult>;
	placeCard: (
		puzzleId: UUID,
		cardId: UUID,
		gapIndex: number
	) => Promise<PlacementResult>;
	/** The title and image of the card the next reveal deals, never its date; null when the hand is empty. */
	previewNextCard: (puzzleId: UUID) => Promise<HandCard | null>;
	getEndScreenStats: (puzzleId: UUID) => Promise<EndScreenStats>;
};

/** The numbers shown once a game has ended. */
export type EndScreenStats = {
	own: {
		score: ScoreBreakdown;
		cardCount: number;
		/** The cards placed correctly at the first try. */
		firstTryCardIds: UUID[];
		mistakeCount: number;
		/** How many tries it took to place each card, by card. */
		triesByCardId: Record<UUID, number>;
		durationMilliseconds: number;
		averageMillisecondsPerCard: number;
	};
	/** The daily streak, or null for a player who is not signed in. */
	streak: StreakStats | null;
	/** The achievements this game earned. */
	earnedAchievementIds: AchievementId[];
	/** The kind of the puzzle the game belongs to. */
	puzzleKind: Exclude<GameKind, 'archive'>;
	/** Whether the game was finished after its puzzle closed, which keeps it out of the streak and the comparison. */
	isArchive: boolean;
	/** How the players who finished the puzzle while it was open fared; null when none did. */
	players: PlayerComparison | null;
};
