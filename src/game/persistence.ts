import { randomUUID } from 'node:crypto';

import {
	and,
	asc,
	desc,
	eq,
	gt,
	inArray,
	isNotNull,
	lte,
	not
} from 'drizzle-orm';

import type { PlayerIdentity } from '@/auth/session';
import { getCardImageUrl } from '@/card-bank/image-url';
import { cardImageSize } from '@/const';
import {
	playerGameEvents,
	playerGames,
	puzzleCards,
	puzzles
} from '@/database/schema';
import type { AppDatabase } from '@/database/test-database';
import { achievementThresholds } from '@/game/achievements';
import type { UUID } from '@/types';
import { calculateDailyStreak } from '@/user/streak';

import { isArchiveGame } from './archive-rule';
import { NoActivePuzzleError } from './errors';
import {
	dateComparisonModeForCards,
	emptyScoreBreakdown,
	findCorrectGapRange,
	scorePlacement
} from './rules';
import type {
	EndScreenStats,
	GameKind,
	GameState,
	HandCard,
	PlacementOutcome,
	PlayerComparison,
	TimelineEntry
} from './types';

type DatabaseExecutor = Pick<AppDatabase, 'select' | 'insert' | 'update'>;
type PuzzleKind = Exclude<GameKind, 'archive'>;

function toTimelineDate(card: typeof puzzleCards.$inferSelect) {
	return {
		year: card.year,
		...(card.month === null ? {} : { month: card.month }),
		...(card.day === null ? {} : { day: card.day }),
		precision: card.precision,
		approximate: card.approximate
	};
}

function toHandCard(card: typeof puzzleCards.$inferSelect): HandCard {
	return {
		id: card.cardId,
		title: card.title,
		image: {
			id: card.imageId,
			author: card.imageAuthor,
			license: card.imageLicense,
			sourceUrl: card.imageSourceUrl,
			width: cardImageSize.width,
			height: cardImageSize.height
		}
	};
}

function toTimelineEntry(card: typeof puzzleCards.$inferSelect): TimelineEntry {
	return { ...toHandCard(card), date: toTimelineDate(card) };
}

async function findActivePuzzle(
	database: DatabaseExecutor,
	kind: PuzzleKind,
	now: Date
) {
	const activePuzzles = await database
		.select()
		.from(puzzles)
		.where(
			and(
				eq(puzzles.kind, kind),
				eq(puzzles.status, 'published'),
				lte(puzzles.opensAt, now),
				gt(puzzles.closesAt, now)
			)
		)
		.orderBy(desc(puzzles.opensAt))
		.limit(2);
	if (activePuzzles.length > 1) {
		throw new Error(
			`More than one published ${kind} puzzle is currently open.`
		);
	}
	const puzzle = activePuzzles[0];
	if (!puzzle) throw new NoActivePuzzleError(kind);
	return puzzle;
}

async function findPuzzle(database: DatabaseExecutor, puzzleId: UUID) {
	const [puzzle] = await database
		.select()
		.from(puzzles)
		.where(eq(puzzles.id, puzzleId))
		.limit(1);
	if (puzzle?.status !== 'published') {
		throw new Error('Puzzle not found or not published.');
	}
	return puzzle;
}

async function findPlayerGame(
	database: DatabaseExecutor,
	playerId: string,
	puzzleId: UUID
) {
	const [game] = await database
		.select()
		.from(playerGames)
		.where(
			and(
				eq(playerGames.playerId, playerId),
				eq(playerGames.puzzleId, puzzleId)
			)
		)
		.limit(1);
	return game;
}

async function ensurePlayerGame(
	database: DatabaseExecutor,
	player: PlayerIdentity,
	puzzle: typeof puzzles.$inferSelect,
	now: Date
) {
	if (puzzle.opensAt > now || (puzzle.closesAt <= now && player.isAnonymous)) {
		throw new Error('This puzzle is not available to play.');
	}
	let game = await findPlayerGame(database, player.id, puzzle.id);
	if (game) return game;

	await database
		.insert(playerGames)
		.values({
			id: randomUUID() as UUID,
			playerId: player.id,
			playerType: player.isAnonymous ? 'guest' : 'account',
			puzzleId: puzzle.id,
			status: 'in_progress'
		})
		.onConflictDoNothing();
	game = await findPlayerGame(database, player.id, puzzle.id);
	if (!game) throw new Error('Could not create or load the player game.');
	return game;
}

async function loadPuzzleCards(database: DatabaseExecutor, puzzleId: UUID) {
	const cards = await database
		.select()
		.from(puzzleCards)
		.where(eq(puzzleCards.puzzleId, puzzleId))
		.orderBy(asc(puzzleCards.position));
	if (cards.length < 2 || cards[0]?.role !== 'anchor') {
		throw new Error(
			'The published puzzle must contain an anchor and at least one hand card.'
		);
	}
	return cards;
}

async function loadGameEvents(database: DatabaseExecutor, gameId: UUID) {
	return await database
		.select()
		.from(playerGameEvents)
		.where(eq(playerGameEvents.gameId, gameId))
		.orderBy(asc(playerGameEvents.sequence));
}

function reconstructPlacements(
	cards: (typeof puzzleCards.$inferSelect)[],
	events: Awaited<ReturnType<typeof loadGameEvents>>
) {
	const cardsById = new Map(cards.map(card => [card.id, card]));
	const attemptsByCard = new Map<UUID, number>();
	const timeline = [toTimelineEntry(cards[0]!)];
	const placements: PlacementOutcome[] = [];
	let scoreBreakdown = emptyScoreBreakdown;

	for (const event of events) {
		if (event.type !== 'placement_attempted') continue;
		const card = cardsById.get(event.puzzleCardId);
		if (card?.role !== 'hand') {
			throw new Error(
				'A saved placement references a card outside its puzzle.'
			);
		}
		if (event.gapIndex === null || event.isCorrect === null) {
			throw new Error('A saved placement is missing its judgment.');
		}
		const previousAttemptCount = attemptsByCard.get(card.id) ?? 0;
		const { scoreBreakdown: nextScoreBreakdown, timeBonus } = scorePlacement({
			previous: scoreBreakdown,
			isCorrect: event.isCorrect,
			previousAttemptCount,
			elapsedMilliseconds: event.elapsedMilliseconds ?? 0,
			timelineLength: timeline.length
		});
		scoreBreakdown = nextScoreBreakdown;
		attemptsByCard.set(card.id, previousAttemptCount + 1);

		if (event.isCorrect) {
			if (event.gapIndex > timeline.length) {
				throw new Error('A saved placement has an invalid timeline gap.');
			}
			placements.push({
				type: 'correct',
				cardId: card.cardId,
				gapIndex: event.gapIndex,
				date: toTimelineDate(card),
				timeBonus,
				scoreBreakdown
			});
			timeline.splice(event.gapIndex, 0, toTimelineEntry(card));
		} else {
			placements.push({
				type: 'incorrect',
				cardId: card.cardId,
				gapIndex: event.gapIndex,
				scoreBreakdown
			});
		}
	}

	return { timeline, placements, scoreBreakdown, attemptsByCard };
}

function toGameState(
	puzzle: typeof puzzles.$inferSelect,
	cards: (typeof puzzleCards.$inferSelect)[],
	game: typeof playerGames.$inferSelect | undefined,
	events: Awaited<ReturnType<typeof loadGameEvents>>
): GameState {
	const handCards = cards.filter(card => card.role === 'hand');
	const cardsById = new Map(cards.map(card => [card.id, card]));
	const currentCard = game?.currentPuzzleCardId
		? cardsById.get(game.currentPuzzleCardId)
		: undefined;
	if (game?.currentPuzzleCardId && currentCard?.role !== 'hand') {
		throw new Error('The saved current card does not belong to this puzzle.');
	}

	const reconstructed = reconstructPlacements(cards, events);
	const placedCardIds = new Set(
		reconstructed.placements
			.filter(placement => placement.type === 'correct')
			.map(placement => placement.cardId)
	);
	const remainingHandCount =
		handCards.length - placedCardIds.size - (currentCard ? 1 : 0);
	if (remainingHandCount < 0) {
		throw new Error('The saved game contains more placements than the puzzle.');
	}

	const blockedGapIndices = currentCard
		? events
				.filter(
					event =>
						event.type === 'placement_attempted' &&
						event.puzzleCardId === currentCard.id &&
						event.isCorrect === false
				)
				.map(event => event.gapIndex)
				.filter((gapIndex): gapIndex is number => gapIndex !== null)
		: [];

	return {
		puzzleId: puzzle.id,
		theme: { id: puzzle.themeId, label: puzzle.themeLabel },
		era: puzzle.era,
		comparisonMode: dateComparisonModeForCards(cards),
		difficulty: puzzle.difficulty,
		timeline: reconstructed.timeline,
		handCount: remainingHandCount,
		revealedCard: currentCard ? toHandCard(currentCard) : null,
		blockedGapIndices,
		placements: reconstructed.placements,
		scoreBreakdown: game?.scoreBreakdown ?? reconstructed.scoreBreakdown,
		finished: game?.status === 'completed',
		startedAt: game?.startedAt?.getTime() ?? null,
		finishedAt: game?.finishedAt?.getTime() ?? null
	};
}

function buildImageSources(cards: (typeof puzzleCards.$inferSelect)[]) {
	const imageSourceById: Record<UUID, string> = {};
	for (const card of cards) {
		imageSourceById[card.imageId] = getCardImageUrl(card.imageId);
	}
	return imageSourceById;
}

async function loadPuzzleGame(
	database: DatabaseExecutor,
	puzzle: typeof puzzles.$inferSelect,
	player: PlayerIdentity | null
) {
	const cards = await loadPuzzleCards(database, puzzle.id);
	const game = player
		? await findPlayerGame(database, player.id, puzzle.id)
		: undefined;
	const events = game ? await loadGameEvents(database, game.id) : [];

	return {
		initialState: toGameState(puzzle, cards, game, events),
		imageSourceById: buildImageSources(cards)
	};
}

export async function loadGameFromDatabase(
	database: AppDatabase,
	kind: PuzzleKind,
	player: PlayerIdentity | null,
	now: Date
) {
	const puzzle = await findActivePuzzle(database, kind, now);
	return await loadPuzzleGame(database, puzzle, player);
}

/**
 * Loads a closed puzzle to play from the archive, with the player's saved progress.
 *
 * @returns The game once loaded; `open` with the puzzle kind for a puzzle still open; `account-required` for a guest or a visitor without a session; `unavailable` for a puzzle that is unknown, unpublished or not yet open.
 */
export async function loadArchiveGameFromDatabase(
	database: AppDatabase,
	puzzleId: UUID,
	player: PlayerIdentity | null,
	now: Date
) {
	const [puzzle] = await database
		.select()
		.from(puzzles)
		.where(eq(puzzles.id, puzzleId))
		.limit(1);
	if (puzzle?.status !== 'published' || puzzle.opensAt > now) {
		return { type: 'unavailable' } as const;
	}
	if (puzzle.closesAt > now) {
		return { type: 'open', kind: puzzle.kind } as const;
	}
	if (!player || player.isAnonymous) {
		return { type: 'account-required' } as const;
	}
	return {
		type: 'loaded' as const,
		...(await loadPuzzleGame(database, puzzle, player))
	};
}

async function loadActionContext(
	database: DatabaseExecutor,
	player: PlayerIdentity,
	puzzleId: UUID,
	now: Date
) {
	const puzzle = await findPuzzle(database, puzzleId);
	const game = await ensurePlayerGame(database, player, puzzle, now);
	const cards = await loadPuzzleCards(database, puzzleId);
	const events = await loadGameEvents(database, game.id);
	return { puzzle, game, cards, events };
}

function nextHandCard(
	cards: (typeof puzzleCards.$inferSelect)[],
	state: GameState
) {
	if (state.revealedCard) {
		return cards.find(card => card.cardId === state.revealedCard?.id);
	}
	const placedCardIds = new Set(
		state.placements
			.filter(placement => placement.type === 'correct')
			.map(placement => placement.cardId)
	);
	return cards.find(
		card => card.role === 'hand' && !placedCardIds.has(card.cardId)
	);
}

export async function previewNextCardFromDatabase(
	database: AppDatabase,
	player: PlayerIdentity,
	puzzleId: UUID,
	now = new Date()
): Promise<HandCard | null> {
	return await database.transaction(async transaction => {
		const { puzzle, game, cards, events } = await loadActionContext(
			transaction,
			player,
			puzzleId,
			now
		);
		if (game.status === 'completed') return null;
		const state = toGameState(puzzle, cards, game, events);
		const card = nextHandCard(cards, state);
		return card ? toHandCard(card) : null;
	});
}

export async function revealCardInDatabase(
	database: AppDatabase,
	player: PlayerIdentity,
	puzzleId: UUID,
	now = new Date()
) {
	return await database.transaction(async transaction => {
		const { puzzle, game, cards, events } = await loadActionContext(
			transaction,
			player,
			puzzleId,
			now
		);
		if (game.status === 'completed' || game.currentPuzzleCardId) {
			return { type: 'refused' } as const;
		}
		const state = toGameState(puzzle, cards, game, events);
		if (state.handCount === 0) {
			throw new Error('The puzzle hand is empty before the game is complete.');
		}
		const card = nextHandCard(cards, state);
		if (!card) throw new Error('No undrawn card is available.');

		const startedAt = game.startedAt ?? now;
		await transaction.insert(playerGameEvents).values({
			id: randomUUID() as UUID,
			gameId: game.id,
			sequence: events.length + 1,
			type: 'card_revealed',
			puzzleCardId: card.id,
			occurredAt: now
		});
		await transaction
			.update(playerGames)
			.set({
				startedAt,
				currentPuzzleCardId: card.id,
				currentCardRevealedAt: now,
				updatedAt: now
			})
			.where(eq(playerGames.id, game.id));

		return {
			type: 'revealed' as const,
			card: toHandCard(card),
			startedAt: startedAt.getTime()
		};
	});
}

export async function placeCardInDatabase(
	database: AppDatabase,
	player: PlayerIdentity,
	puzzleId: UUID,
	cardId: UUID,
	gapIndex: number,
	now = new Date()
) {
	if (!Number.isInteger(gapIndex) || gapIndex < 0) {
		throw new Error('Timeline gap must be a non-negative integer.');
	}
	return await database.transaction(async transaction => {
		const { puzzle, game, cards, events } = await loadActionContext(
			transaction,
			player,
			puzzleId,
			now
		);
		if (game.status === 'completed') return { type: 'refused' } as const;
		if (!game.currentPuzzleCardId || !game.currentCardRevealedAt) {
			throw new Error('There is no revealed card to place.');
		}

		const state = toGameState(puzzle, cards, game, events);
		const card = cards.find(
			candidate => candidate.id === game.currentPuzzleCardId
		);
		if (card?.role !== 'hand' || card.cardId !== cardId) {
			throw new Error('The submitted card is not the player’s current card.');
		}
		if (state.blockedGapIndices.includes(gapIndex)) {
			return { type: 'refused' } as const;
		}
		if (gapIndex > state.timeline.length) {
			throw new Error('Timeline gap is outside the current timeline.');
		}

		const { first, last } = findCorrectGapRange(
			state.timeline,
			toTimelineEntry(card).date,
			state.comparisonMode
		);
		const isCorrect = gapIndex >= first && gapIndex <= last;
		const previousAttemptCount = events.filter(
			event =>
				event.type === 'placement_attempted' && event.puzzleCardId === card.id
		).length;
		const elapsedMilliseconds = Math.max(
			0,
			now.getTime() - game.currentCardRevealedAt.getTime()
		);
		const { scoreBreakdown, timeBonus } = scorePlacement({
			previous: state.scoreBreakdown,
			isCorrect,
			previousAttemptCount,
			elapsedMilliseconds,
			timelineLength: state.timeline.length
		});
		const finished = isCorrect && state.handCount === 0;
		const finishedAt = finished ? now : null;
		const durationMilliseconds =
			finishedAt && game.startedAt
				? finishedAt.getTime() - game.startedAt.getTime()
				: null;
		const hadPreviousMistake = events.some(
			event =>
				event.type === 'placement_attempted' &&
				event.puzzleCardId === card.id &&
				event.isCorrect === false
		);

		await transaction.insert(playerGameEvents).values({
			id: randomUUID() as UUID,
			gameId: game.id,
			sequence: events.length + 1,
			type: 'placement_attempted',
			puzzleCardId: card.id,
			attemptNumber: previousAttemptCount + 1,
			gapIndex,
			correctGapIndex: isCorrect ? null : first,
			isCorrect,
			elapsedMilliseconds,
			scoreDelta: scoreBreakdown.total - state.scoreBreakdown.total,
			occurredAt: now
		});
		await transaction
			.update(playerGames)
			.set({
				status: finished ? 'completed' : 'in_progress',
				finishedAt,
				currentPuzzleCardId: isCorrect ? null : card.id,
				currentCardRevealedAt: isCorrect ? null : game.currentCardRevealedAt,
				score: scoreBreakdown.total,
				scoreBreakdown,
				cardsPlaced: game.cardsPlaced + (isCorrect ? 1 : 0),
				mistakeCardCount:
					game.mistakeCardCount + (!isCorrect && !hadPreviousMistake ? 1 : 0),
				durationMilliseconds,
				updatedAt: now
			})
			.where(eq(playerGames.id, game.id));

		const outcome: PlacementOutcome = isCorrect
			? {
					type: 'correct',
					cardId: card.cardId,
					gapIndex,
					date: toTimelineDate(card),
					timeBonus,
					scoreBreakdown
				}
			: {
					type: 'incorrect',
					cardId: card.cardId,
					gapIndex,
					scoreBreakdown
				};
		return {
			type: 'judged' as const,
			outcome,
			blockedGapIndices: isCorrect
				? []
				: [...state.blockedGapIndices, gapIndex],
			finishedAt: finishedAt?.getTime() ?? null
		};
	});
}

function percentile(count: number, total: number) {
	return Math.round((100 * count) / total);
}

function maximumScore(handCardCount: number) {
	return Array.from(
		{ length: handCardCount },
		(_, index) => 5 + Math.ceil((index + 1) / 2)
	).reduce((total, points) => total + points, 0);
}

function makeDurationCurve(durations: number[]) {
	const fastest = Math.min(...durations);
	const slowest = Math.max(...durations);
	if (fastest === slowest) {
		return [
			{ durationMilliseconds: Math.max(0, fastest - 1), density: 0 },
			{ durationMilliseconds: fastest + 1, density: durations.length }
		];
	}

	const bucketCount = Math.min(32, durations.length);
	const bucketWidth = (slowest - fastest) / bucketCount;
	const counts = Array.from({ length: bucketCount }, () => 0);
	for (const duration of durations) {
		const index = Math.min(
			bucketCount - 1,
			Math.floor((duration - fastest) / bucketWidth)
		);
		counts[index] = counts[index]! + 1;
	}
	return counts.map((density, index) => ({
		durationMilliseconds: Math.round(fastest + (index + 0.5) * bucketWidth),
		density
	}));
}

function buildPlayerComparison(
	handCards: (typeof puzzleCards.$inferSelect)[],
	games: { id: UUID; score: number; durationMilliseconds: number | null }[],
	events: {
		gameId: UUID;
		puzzleCardId: UUID;
		type: 'placement_attempted';
		attemptNumber: number | null;
	}[],
	own: { score: number; durationMilliseconds: number }
): PlayerComparison | null {
	const completedGames = games.filter(
		(game): game is typeof game & { durationMilliseconds: number } =>
			game.durationMilliseconds !== null
	);
	if (completedGames.length === 0) return null;
	const maxScore = maximumScore(handCards.length);
	const scoreCounts = Array.from({ length: maxScore + 1 }, () => 0);
	const durations = completedGames.map(game => game.durationMilliseconds);
	const scores = completedGames.map(game => game.score);
	for (const score of scores) {
		if (score < 0 || score > maxScore) {
			throw new Error('A completed game has a score outside the puzzle range.');
		}
		scoreCounts[score] = scoreCounts[score]! + 1;
	}

	const attemptsByGameAndCard = new Map<string, number>();
	for (const event of events) {
		if (event.type !== 'placement_attempted' || event.attemptNumber === null) {
			continue;
		}
		const key = `${event.gameId}:${event.puzzleCardId}`;
		attemptsByGameAndCard.set(key, (attemptsByGameAndCard.get(key) ?? 0) + 1);
	}
	const cards = handCards.map(card => {
		const tryCounts = [0, 0, 0, 0, 0];
		let firstTryCount = 0;
		for (const game of completedGames) {
			const attempts = attemptsByGameAndCard.get(`${game.id}:${card.id}`) ?? 0;
			if (attempts === 0) {
				throw new Error('A completed game is missing a card placement.');
			}
			tryCounts[Math.min(attempts - 1, 4)]! += 1;
			if (attempts === 1) firstTryCount += 1;
		}
		return {
			cardId: card.cardId,
			firstTryPercent: percentile(firstTryCount, completedGames.length),
			tryCounts
		};
	});
	const sortedScores = scores.toSorted((first, second) => first - second);
	const sortedDurations = durations.toSorted((first, second) => first - second);
	return {
		playerCount: completedGames.length,
		scoreCounts,
		medianScore: sortedScores[Math.floor(sortedScores.length / 2)]!,
		bestScore: sortedScores.at(-1)!,
		beatenScorePercent: percentile(
			scores.filter(score => score < own.score).length,
			completedGames.length
		),
		beatenTimePercent: percentile(
			durations.filter(duration => duration > own.durationMilliseconds).length,
			completedGames.length
		),
		medianDurationMilliseconds:
			sortedDurations[Math.floor(sortedDurations.length / 2)]!,
		fastestDurationMilliseconds: sortedDurations[0]!,
		durationCurve: makeDurationCurve(durations),
		cards
	};
}

async function getPlayerStreak(
	database: DatabaseExecutor,
	playerId: string,
	now: Date
) {
	const completedDays = await database
		.select({ opensAt: puzzles.opensAt })
		.from(playerGames)
		.innerJoin(puzzles, eq(playerGames.puzzleId, puzzles.id))
		.where(
			and(
				eq(playerGames.playerId, playerId),
				eq(playerGames.status, 'completed'),
				eq(puzzles.kind, 'daily'),
				not(isArchiveGame)
			)
		);
	return calculateDailyStreak(
		completedDays.map(({ opensAt }) => opensAt),
		now
	);
}

export async function getEndScreenStatsFromDatabase(
	database: AppDatabase,
	player: PlayerIdentity,
	puzzleId: UUID,
	now = new Date()
): Promise<EndScreenStats> {
	const puzzle = await findPuzzle(database, puzzleId);
	const game = await findPlayerGame(database, player.id, puzzleId);
	if (game?.status !== 'completed') {
		throw new Error('The player’s game has not ended.');
	}
	if (
		game.scoreBreakdown === null ||
		game.durationMilliseconds === null ||
		game.startedAt === null
	) {
		throw new Error('The completed game is missing its final statistics.');
	}

	const cards = await loadPuzzleCards(database, puzzleId);
	const handCards = cards.filter(card => card.role === 'hand');
	const events = await loadGameEvents(database, game.id);
	const placementEvents = events.filter(
		event => event.type === 'placement_attempted'
	);
	const attemptsByCard = new Map<UUID, number>();
	const cardsWithMistakes = new Set<UUID>();
	for (const event of placementEvents) {
		const card = cards.find(candidate => candidate.id === event.puzzleCardId);
		if (!card)
			throw new Error('A saved move references a missing puzzle card.');
		attemptsByCard.set(card.cardId, (attemptsByCard.get(card.cardId) ?? 0) + 1);
		if (event.isCorrect === false) cardsWithMistakes.add(card.cardId);
	}
	const firstTryCardIds = handCards
		.map(card => card.cardId)
		.filter(cardId => !cardsWithMistakes.has(cardId));
	const triesByCardId = Object.fromEntries(
		handCards.map(card => [card.cardId, attemptsByCard.get(card.cardId) ?? 0])
	);

	const completedGames = await database
		.select({
			id: playerGames.id,
			score: playerGames.score,
			durationMilliseconds: playerGames.durationMilliseconds
		})
		.from(playerGames)
		.innerJoin(puzzles, eq(playerGames.puzzleId, puzzles.id))
		.where(
			and(
				eq(playerGames.puzzleId, puzzleId),
				eq(playerGames.status, 'completed'),
				isNotNull(playerGames.durationMilliseconds),
				not(isArchiveGame)
			)
		);
	const gameIds = completedGames.map(completed => completed.id);
	const comparisonEvents = gameIds.length
		? await database
				.select({
					gameId: playerGameEvents.gameId,
					puzzleCardId: playerGameEvents.puzzleCardId,
					type: playerGameEvents.type,
					attemptNumber: playerGameEvents.attemptNumber
				})
				.from(playerGameEvents)
				.where(
					and(
						inArray(playerGameEvents.gameId, gameIds),
						eq(playerGameEvents.type, 'placement_attempted')
					)
				)
		: [];
	const players = buildPlayerComparison(
		handCards,
		completedGames,
		comparisonEvents.map(event => ({
			gameId: event.gameId,
			puzzleCardId: event.puzzleCardId,
			type: 'placement_attempted' as const,
			attemptNumber: event.attemptNumber
		})),
		{ score: game.score, durationMilliseconds: game.durationMilliseconds }
	);
	const durationMilliseconds = game.durationMilliseconds;
	const [archiveFlag] = await database
		.select({ isArchive: isArchiveGame })
		.from(playerGames)
		.innerJoin(puzzles, eq(playerGames.puzzleId, puzzles.id))
		.where(eq(playerGames.id, game.id))
		.limit(1);
	const isArchive = archiveFlag?.isArchive ?? false;
	const earnedAchievementIds = [
		...(firstTryCardIds.length === handCards.length
			? (['flawless'] as const)
			: []),
		...(durationMilliseconds < achievementThresholds.swiftMilliseconds
			? (['swift'] as const)
			: [])
	];
	const streak = player.isAnonymous
		? null
		: await getPlayerStreak(database, player.id, now);

	return {
		own: {
			score: game.scoreBreakdown,
			cardCount: handCards.length,
			firstTryCardIds,
			mistakeCount: placementEvents.filter(event => event.isCorrect === false)
				.length,
			triesByCardId,
			durationMilliseconds,
			averageMillisecondsPerCard: durationMilliseconds / handCards.length
		},
		streak,
		earnedAchievementIds,
		puzzleKind: puzzle.kind,
		isArchive,
		players
	};
}
