import type { TimelineCardImage, TimelineDate, TopicTag, UUID } from '@/types';

import type { Era } from './eras';
import ancientPuzzle from './mock/ancient.json';
import contemporaryPuzzle from './mock/contemporary.json';
import earlyModernPuzzle from './mock/early-modern.json';
import medievalPuzzle from './mock/medieval.json';
import modernPuzzle from './mock/modern.json';
import type {
	GameState,
	GameSummary,
	HandCard,
	PlacementOutcome,
	TimelineEntry
} from './types';

type MockCard = TimelineEntry & { imageSource: string };

type MockPuzzle = {
	id: UUID;
	theme: TopicTag;
	era: Era | 'mixed';
	yearOnly: boolean;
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

const gameByPuzzleId = new Map<UUID, GameState>();

const imageSourceById = new Map(
	puzzles.flatMap(({ anchor, hand }) =>
		[anchor, ...hand].map(
			({ image, imageSource }) => [image.id, imageSource] as const
		)
	)
);

/** The URL of a mock card image, standing in for the image delivery real cards will have. */
export function getMockImageSource({ id }: TimelineCardImage) {
	return imageSourceById.get(id);
}

const networkDelayMilliseconds = 300;

function simulateNetwork() {
	// oxlint-disable-next-line promise/avoid-new
	return new Promise(resolve => setTimeout(resolve, networkDelayMilliseconds));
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

function readGame(puzzle: MockPuzzle): GameState {
	return (
		gameByPuzzleId.get(puzzle.id) ?? {
			puzzleId: puzzle.id,
			theme: puzzle.theme,
			era: puzzle.era,
			yearOnly: puzzle.yearOnly,
			timeline: [toTimelineEntry(puzzle.anchor)],
			handCount: puzzle.hand.length,
			revealedCard: null,
			placements: [],
			finished: false
		}
	);
}

/** Negative when `first` is earlier than `second`; a missing month or day counts as 0. */
function compareDates(
	first: TimelineDate,
	second: TimelineDate,
	yearOnly: boolean
) {
	const fields = yearOnly
		? (['year'] as const)
		: (['year', 'month', 'day'] as const);
	for (const field of fields) {
		const difference = (first[field] ?? 0) - (second[field] ?? 0);
		if (difference !== 0) return difference;
	}
	return 0;
}

export async function getUserGame(puzzleId: UUID): Promise<GameState> {
	const puzzle = findPuzzle(puzzleId);
	await simulateNetwork();
	return readGame(puzzle);
}

/** Flips the next hand card; flipping again before placing returns the same card. */
export async function revealCard(puzzleId: UUID): Promise<HandCard> {
	const puzzle = findPuzzle(puzzleId);
	await simulateNetwork();
	const game = readGame(puzzle);
	if (game.revealedCard) return game.revealedCard;
	const nextCard = puzzle.hand[game.placements.length];
	if (!nextCard) throw new Error('The hand is empty');
	const revealedCard = toHandCard(nextCard);
	gameByPuzzleId.set(puzzleId, {
		...game,
		handCount: game.handCount - 1,
		revealedCard
	});
	return revealedCard;
}

/**
 * Judges the revealed card against the gap and puts it at its correct position on the timeline.
 * Every gap between entries equal in date to the card counts as correct.
 */
export async function placeCard(
	puzzleId: UUID,
	cardId: UUID,
	gapIndex: number
): Promise<PlacementOutcome> {
	const puzzle = findPuzzle(puzzleId);
	await simulateNetwork();
	const game = readGame(puzzle);
	const card = puzzle.hand.find(({ id }) => id === cardId);
	if (!card || game.revealedCard?.id !== cardId) {
		throw new Error(`Card ${cardId} is not revealed`);
	}
	const compareToCard = (entry: TimelineEntry) =>
		compareDates(entry.date, card.date, puzzle.yearOnly);
	const correctGapIndex = game.timeline.filter(
		entry => compareToCard(entry) < 0
	).length;
	const lastCorrectGapIndex =
		game.timeline.findLastIndex(entry => compareToCard(entry) <= 0) + 1;
	const isCorrect =
		gapIndex >= correctGapIndex && gapIndex <= lastCorrectGapIndex;
	const outcome: PlacementOutcome = isCorrect
		? { type: 'correct', cardId, gapIndex, date: card.date }
		: {
				type: 'incorrect',
				cardId,
				gapIndex,
				correctGapIndex,
				date: card.date
			};
	const placements = [...game.placements, outcome];
	gameByPuzzleId.set(puzzleId, {
		...game,
		timeline: game.timeline.toSpliced(
			isCorrect ? gapIndex : correctGapIndex,
			0,
			toTimelineEntry(card)
		),
		revealedCard: null,
		placements,
		finished: placements.length === puzzle.hand.length
	});
	return outcome;
}

export async function getGameSummary(puzzleId: UUID): Promise<GameSummary> {
	const puzzle = findPuzzle(puzzleId);
	await simulateNetwork();
	const { timeline, placements } = readGame(puzzle);
	return {
		timeline: timeline.map(entry => ({
			...entry,
			outcome: placements.find(({ cardId }) => cardId === entry.id) ?? null
		})),
		placements
	};
}
