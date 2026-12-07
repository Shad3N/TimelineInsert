import type { TimelineCardImage, TopicTag, UUID } from '@/types';

import type { AchievementId } from './achievements';
import type { Era } from './eras';
import { compareWithPlayers } from './mock-players';
import ancientPuzzle from './mock/ancient.json';
import contemporaryPuzzle from './mock/contemporary.json';
import earlyModernPuzzle from './mock/early-modern.json';
import medievalPuzzle from './mock/medieval.json';
import modernPuzzle from './mock/modern.json';
import {
	dateComparisonModeForCards,
	emptyScoreBreakdown,
	findCorrectGapRange,
	scorePlacement
} from './rules';
import type {
	EndScreenStats,
	GameState,
	HandCard,
	PlacementOutcome,
	PlacementResult,
	PuzzleDifficulty,
	RevealResult,
	TimelineEntry
} from './types';

type MockCard = TimelineEntry & { imageSource: string };

type MockPuzzle = {
	id: UUID;
	theme: TopicTag;
	era: Era | 'mixed';
	anchor: MockCard;
	/** Cards in the order they are revealed. */
	hand: MockCard[];
};

const puzzles = [
	ancientPuzzle,
	medievalPuzzle,
	earlyModernPuzzle,
	modernPuzzle,
	contemporaryPuzzle
] as MockPuzzle[];

export const mockPuzzleIdByEra = {
	'ancient': ancientPuzzle.id,
	'medieval': medievalPuzzle.id,
	'early-modern': earlyModernPuzzle.id,
	'modern': modernPuzzle.id,
	'contemporary': contemporaryPuzzle.id
} as Record<Era, UUID>;

// TODO(backend): The backend computes the level from how close the card dates
//   are in their own scale and how well known the cards are, and sends only the
//   level.
const difficultyByPuzzleId = {
	[ancientPuzzle.id]: 'easy',
	[medievalPuzzle.id]: 'hard',
	[earlyModernPuzzle.id]: 'easy',
	[modernPuzzle.id]: 'medium',
	[contemporaryPuzzle.id]: 'medium'
} as Record<UUID, PuzzleDifficulty>;

/** Everything the mock server remembers about one player. */
export type GameStore = {
	gameByPuzzleId: Map<UUID, GameState>;
	/** When the server dealt the revealed card of each puzzle, in epoch milliseconds. */
	revealedAtByPuzzleId: Map<UUID, number>;
	/** Whether the player counts as signed in. */
	isSignedIn: boolean;
	/** Fixed time every call takes, replacing the default delays. */
	delayMilliseconds?: number;
};

export function createGameStore(
	options: Pick<GameStore, 'isSignedIn' | 'delayMilliseconds'>
): GameStore {
	return {
		gameByPuzzleId: new Map(),
		revealedAtByPuzzleId: new Map(),
		...options
	};
}

const mockStore = createGameStore({ isSignedIn: true });

const imageSourceById = new Map(
	puzzles.flatMap(({ anchor, hand }) =>
		[anchor, ...hand].map(
			({ image, imageSource }) => [image.id, imageSource] as const
		)
	)
);

/** The server calls the game makes, answered by the in-browser mock server. */
export const mockGameActions = {
	revealCard,
	placeCard,
	previewNextCard,
	getEndScreenStats
};

/** The URL of every mock card image by image id, for pages that show the cards of a puzzle. */
export function getMockImageSources() {
	return Object.fromEntries(imageSourceById);
}

/** The URL of a mock card image, standing in for the image delivery real cards will have. */
export function getMockImageSource({ id }: TimelineCardImage) {
	return imageSourceById.get(id);
}

const networkDelayMilliseconds = 300;
const revealDelayMilliseconds = 100;

function simulateNetwork(
	store: GameStore,
	delayMilliseconds = networkDelayMilliseconds
) {
	// oxlint-disable-next-line promise/avoid-new
	return new Promise(resolve =>
		setTimeout(resolve, store.delayMilliseconds ?? delayMilliseconds)
	);
}

function findPuzzle(puzzleId: UUID) {
	const puzzle = puzzles.find(({ id }) => id === puzzleId);
	if (!puzzle) throw new Error(`Unknown puzzle ${puzzleId}`);
	return puzzle;
}

function toHandCard({ id, title, image }: MockCard): HandCard {
	return { id, title, image };
}

function toTimelineEntry({ id, title, image, date }: MockCard): TimelineEntry {
	return { id, title, image, date };
}

function readGame(puzzle: MockPuzzle, store = mockStore): GameState {
	return (
		store.gameByPuzzleId.get(puzzle.id) ?? {
			puzzleId: puzzle.id,
			theme: puzzle.theme,
			era: puzzle.era,
			comparisonMode: dateComparisonModeForCards(
				[puzzle.anchor, ...puzzle.hand].map(card => card.date)
			),
			difficulty: difficultyByPuzzleId[puzzle.id]!,
			timeline: [toTimelineEntry(puzzle.anchor)],
			handCount: puzzle.hand.length,
			revealedCard: null,
			blockedGapIndices: [],
			placements: [],
			scoreBreakdown: emptyScoreBreakdown,
			finished: false,
			startedAt: null,
			finishedAt: null
		}
	);
}

export async function getUserGame(
	puzzleId: UUID,
	store = mockStore
): Promise<GameState> {
	const puzzle = findPuzzle(puzzleId);
	await simulateNetwork(store);
	return readGame(puzzle, store);
}

/** The hand cards in reveal order; a card placed correctly leaves the deck. */
function readDeck(puzzle: MockPuzzle, placements: PlacementOutcome[]) {
	const placedCardIds = new Set(
		placements
			.filter(({ type }) => type === 'correct')
			.map(({ cardId }) => cardId)
	);
	return puzzle.hand.filter(({ id }) => !placedCardIds.has(id));
}

/** The card the next reveal deals, without a date and without dealing it. */
export async function previewNextCard(
	puzzleId: UUID,
	store = mockStore
): Promise<HandCard | null> {
	const puzzle = findPuzzle(puzzleId);
	await simulateNetwork(store);
	const nextCard = readDeck(puzzle, readGame(puzzle, store).placements)[0];
	return nextCard ? toHandCard(nextCard) : null;
}

/** Flips the next hand card; refused while a card is held, which includes a rejected card still returning to the hand. The first reveal starts the game clock. */
export async function revealCard(
	puzzleId: UUID,
	store = mockStore
): Promise<RevealResult> {
	const puzzle = findPuzzle(puzzleId);
	await simulateNetwork(store, revealDelayMilliseconds);
	const game = readGame(puzzle, store);
	if (game.revealedCard) return { type: 'refused' };
	const nextCard = readDeck(puzzle, game.placements)[0];
	if (!nextCard) throw new Error('The hand is empty');
	const revealedCard = toHandCard(nextCard);
	const now = Date.now();
	const startedAt = game.startedAt ?? now;
	store.gameByPuzzleId.set(puzzleId, {
		...game,
		handCount: game.handCount - 1,
		revealedCard,
		startedAt
	});
	store.revealedAtByPuzzleId.set(puzzleId, now);
	return { type: 'revealed', card: revealedCard, startedAt };
}

/**
 * Judges the revealed card against the gap and returns the outcome with the game as it stands afterwards.
 * A correct card joins the timeline at the gap; an incorrect one stays revealed and its gap is blocked.
 * The time bonus is measured over `elapsedMilliseconds` from the moment the card was dealt.
 */
function judgePlacement(
	game: GameState,
	card: MockCard,
	gapIndex: number,
	elapsedMilliseconds: number,
	now: number
) {
	const { first, last } = findCorrectGapRange(
		game.timeline,
		card.date,
		game.comparisonMode
	);
	const isCorrect = gapIndex >= first && gapIndex <= last;
	const mistakeCount = game.placements.filter(
		placement => placement.cardId === card.id
	).length;
	const { scoreBreakdown, timeBonus } = scorePlacement({
		previous: game.scoreBreakdown,
		isCorrect,
		previousAttemptCount: mistakeCount,
		elapsedMilliseconds,
		timelineLength: game.timeline.length
	});
	const outcome: PlacementOutcome = isCorrect
		? {
				type: 'correct',
				cardId: card.id,
				gapIndex,
				date: card.date,
				timeBonus,
				scoreBreakdown
			}
		: {
				type: 'incorrect',
				cardId: card.id,
				gapIndex,
				scoreBreakdown
			};
	const isFinished = isCorrect && game.handCount === 0;
	return {
		outcome,
		game: {
			...game,
			timeline: isCorrect
				? game.timeline.toSpliced(gapIndex, 0, toTimelineEntry(card))
				: game.timeline,
			revealedCard: isCorrect ? null : game.revealedCard,
			blockedGapIndices: isCorrect ? [] : [...game.blockedGapIndices, gapIndex],
			placements: [...game.placements, outcome],
			scoreBreakdown,
			finished: isFinished,
			finishedAt: isFinished ? now : null
		}
	};
}

/**
 * Judges the revealed card against the gap. Placing a card in a gap it already failed in is refused without judging it.
 * The time bonus is measured from the moment the card was dealt to the moment this call is handled.
 */
export async function placeCard(
	puzzleId: UUID,
	cardId: UUID,
	gapIndex: number,
	store = mockStore
): Promise<PlacementResult> {
	const puzzle = findPuzzle(puzzleId);
	await simulateNetwork(store);
	const game = readGame(puzzle, store);
	const card = puzzle.hand.find(({ id }) => id === cardId);
	if (!card || game.revealedCard?.id !== cardId) {
		throw new Error(`Card ${cardId} is not revealed`);
	}
	if (game.blockedGapIndices.includes(gapIndex)) return { type: 'refused' };
	const now = Date.now();
	const judged = judgePlacement(
		game,
		card,
		gapIndex,
		now - store.revealedAtByPuzzleId.get(puzzleId)!,
		now
	);
	store.gameByPuzzleId.set(puzzleId, judged.game);
	return {
		type: 'judged',
		outcome: judged.outcome,
		blockedGapIndices: judged.game.blockedGapIndices,
		finishedAt: judged.game.finishedAt
	};
}

const mockSecondsPerCard = [2.5, 4, 9];

/**
 * Restarts the puzzle's game and plays it for the player until `remainingCardCount` hand cards are left: every card is placed
 * correctly, every third one after a mistake. Playing all cards leaves a finished game that ended just now.
 */
export function setMockGameProgress(
	puzzleId: UUID,
	remainingCardCount: number
) {
	const puzzle = findPuzzle(puzzleId);
	mockStore.gameByPuzzleId.delete(puzzleId);
	const playedCards = puzzle.hand.slice(
		0,
		Math.max(0, puzzle.hand.length - remainingCardCount)
	);
	const now = Date.now();
	const startedAt = now - playedCards.length * 9000;
	let game = readGame(puzzle);
	playedCards.forEach((card, index) => {
		const elapsed = mockSecondsPerCard[index % 3]! * 1000;
		const placedAt = startedAt + (index + 1) * 9000;
		const { first, last } = findCorrectGapRange(
			game.timeline,
			card.date,
			game.comparisonMode
		);
		game = {
			...game,
			handCount: game.handCount - 1,
			revealedCard: toHandCard(card),
			startedAt
		};
		const wrongGapIndex = first > 0 ? 0 : game.timeline.length;
		if (index % 3 === 2 && (wrongGapIndex < first || wrongGapIndex > last)) {
			game = judgePlacement(game, card, wrongGapIndex, elapsed, placedAt).game;
		}
		game = judgePlacement(game, card, first, elapsed, placedAt).game;
	});
	mockStore.gameByPuzzleId.set(puzzleId, game);
}

/** Chooses whether the mock server treats the player as signed in. */
export function setMockSignedIn(isSignedIn: boolean) {
	mockStore.isSignedIn = isSignedIn;
}

const swiftDurationMilliseconds = 60_000;
const mockStreak = { current: 6, best: 11 };

/** The stats of a finished game: the player's own numbers and the comparison with the other players of the puzzle. */
export async function getEndScreenStats(
	puzzleId: UUID,
	store = mockStore
): Promise<EndScreenStats> {
	const puzzle = findPuzzle(puzzleId);
	await simulateNetwork(store);
	const { placements, scoreBreakdown, startedAt, finishedAt, finished } =
		readGame(puzzle, store);
	if (!finished || startedAt === null || finishedAt === null) {
		throw new Error('The game has not ended');
	}
	const mistakenCardIds = new Set(
		placements
			.filter(({ type }) => type === 'incorrect')
			.map(({ cardId }) => cardId)
	);
	const durationMilliseconds = finishedAt - startedAt;
	const mistakeCount = mistakenCardIds.size;
	// TODO(backend): Work out which achievements this game earned, save them
	//   for the player and send only the new ones.
	const earnedAchievementIds: AchievementId[] = [
		...(mistakeCount === 0 ? (['flawless'] as const) : []),
		...(durationMilliseconds < swiftDurationMilliseconds
			? (['swift'] as const)
			: [])
	];
	return {
		own: {
			score: scoreBreakdown,
			cardCount: puzzle.hand.length,
			firstTryCardIds: puzzle.hand
				.map(({ id }) => id)
				.filter(id => !mistakenCardIds.has(id)),
			mistakeCount: placements.filter(({ type }) => type === 'incorrect')
				.length,
			triesByCardId: Object.fromEntries(
				puzzle.hand.map(({ id }) => [
					id,
					placements.filter(({ cardId }) => cardId === id).length
				])
			),
			durationMilliseconds,
			averageMillisecondsPerCard: durationMilliseconds / puzzle.hand.length
		},
		// TODO(backend): Load the signed-in player's current and best daily
		//   streak from their saved games; serve null for a player who is not
		//   signed in.
		streak: store.isSignedIn ? mockStreak : null,
		earnedAchievementIds,
		puzzleKind: 'daily',
		isArchive: false,
		players: compareWithPlayers(
			puzzle.hand.map(({ id }) => id),
			{ score: scoreBreakdown.total, durationMilliseconds }
		)
	};
}
