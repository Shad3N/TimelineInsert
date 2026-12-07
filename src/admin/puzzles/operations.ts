import { randomInt, randomUUID } from 'node:crypto';

import { and, asc, eq, inArray, isNull } from 'drizzle-orm';

import { puzzleInputSchema, type PuzzleInput } from '@/admin/puzzles/schemas';
import { eraOf } from '@/card-bank/format';
import {
	cards,
	images,
	playerGames,
	puzzleCards,
	puzzles
} from '@/database/schema';
import type { AppDatabase } from '@/database/test-database';
import { needsYearComparison } from '@/game/rules';
import type { UUID } from '@/types';

import {
	puzzleWindowForDate,
	utcDayStart,
	type AdminPuzzleKind
} from './dates';

const dailyCardCount = 6;
const weeklyCardCount = 8;

export class PuzzleValidationError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'PuzzleValidationError';
	}
}

type PuzzleCard = {
	cardId: UUID;
	title: string;
	description: string | null;
	summary: string | null;
	year: number;
	month: number | null;
	day: number | null;
	precision: (typeof cards.$inferSelect)['precision'];
	approximate: boolean;
	area: (typeof cards.$inferSelect)['area'];
	sitelinks: number;
	wikidataItem: (typeof cards.$inferSelect)['wikidataItem'];
	imageId: UUID;
	imageAuthor: string;
	imageLicense: string;
	imageSourceUrl: string;
	retiredAt: Date | null;
};

type PuzzleDatabase = Pick<
	AppDatabase,
	'select' | 'insert' | 'update' | 'delete'
>;

async function availableCards(database: PuzzleDatabase): Promise<PuzzleCard[]> {
	const rows = await database
		.select({
			cardId: cards.id,
			title: cards.title,
			description: cards.description,
			summary: cards.summary,
			year: cards.year,
			month: cards.month,
			day: cards.day,
			precision: cards.precision,
			approximate: cards.approximate,
			area: cards.area,
			sitelinks: cards.sitelinks,
			wikidataItem: cards.wikidataItem,
			imageId: images.id,
			imageAuthor: images.author,
			imageLicense: images.license,
			imageSourceUrl: images.sourceUrl,
			retiredAt: cards.retiredAt
		})
		.from(cards)
		.innerJoin(images, eq(cards.imageId, images.id))
		.where(isNull(cards.retiredAt))
		.orderBy(asc(cards.year), asc(cards.month), asc(cards.day), asc(cards.id));
	return rows.map(row => ({ ...row, imageId: row.imageId as UUID }));
}

function choose<T>(items: readonly T[]): T {
	return items[randomInt(items.length)]!;
}

function sampleChronologically(
	candidates: PuzzleCard[],
	count: number
): PuzzleCard[] {
	const sorted = candidates.toSorted(
		(first, second) =>
			first.year - second.year ||
			(first.month ?? 0) - (second.month ?? 0) ||
			(first.day ?? 0) - (second.day ?? 0) ||
			first.cardId.localeCompare(second.cardId)
	);
	const selected = Array.from({ length: count }, (_, index) => {
		const start = Math.floor((index * sorted.length) / count);
		const end = Math.floor(((index + 1) * sorted.length) / count);
		return choose(sorted.slice(start, Math.max(start + 1, end)));
	});
	return selected;
}

function shuffle<T>(items: T[]): T[] {
	const shuffled = [...items];
	for (let index = shuffled.length - 1; index > 0; index--) {
		const swapIndex = randomInt(index + 1);
		[shuffled[index], shuffled[swapIndex]] = [
			shuffled[swapIndex]!,
			shuffled[index]!
		];
	}
	return shuffled;
}

function titleCase(value: string): string {
	return value
		.split('-')
		.map(word => word[0]!.toUpperCase() + word.slice(1))
		.join(' ');
}

function difficultyFor(
	selected: PuzzleCard[],
	bank: Pick<PuzzleCard, 'sitelinks'>[]
): 'easy' | 'medium' | 'hard' {
	const orderedSitelinks = bank
		.map(card => card.sitelinks)
		.toSorted((first, second) => first - second);
	if (orderedSitelinks.length === 0) {
		throw new PuzzleValidationError(
			'Difficulty cannot be calculated without active cards with images.'
		);
	}
	const lowerThird = orderedSitelinks[Math.floor(orderedSitelinks.length / 3)]!;
	const upperThird =
		orderedSitelinks[Math.floor((orderedSitelinks.length * 2) / 3)]!;
	const average =
		selected.reduce((total, card) => total + card.sitelinks, 0) /
		selected.length;
	if (average >= upperThird) return 'easy';
	if (average <= lowerThird) return 'hard';
	return 'medium';
}

function snapshotRows(puzzleId: UUID, cardsToSave: PuzzleCard[]) {
	return cardsToSave.map((card, position) => ({
		id: randomUUID() as UUID,
		puzzleId,
		cardId: card.cardId,
		position,
		role: position === 0 ? ('anchor' as const) : ('hand' as const),
		title: card.title,
		description: card.description,
		summary: card.summary,
		year: card.year,
		month: card.month,
		day: card.day,
		precision: card.precision,
		approximate: card.approximate,
		imageId: card.imageId,
		imageAuthor: card.imageAuthor,
		imageLicense: card.imageLicense,
		imageSourceUrl: card.imageSourceUrl
	}));
}

async function persistPuzzle(
	database: PuzzleDatabase,
	window: ReturnType<typeof puzzleWindowForDate>,
	metadata: {
		id: UUID;
		status: 'draft' | 'published';
		themeId: string;
		themeLabel: string;
		era: (typeof puzzles.$inferInsert)['era'];
		difficulty: 'easy' | 'medium' | 'hard';
		cards: PuzzleCard[];
	},
	now: Date,
	isExisting: boolean
): Promise<UUID> {
	const values = {
		status: metadata.status,
		closesAt: window.closesAt,
		themeId: metadata.themeId,
		themeLabel: metadata.themeLabel,
		era: metadata.era,
		difficulty: metadata.difficulty,
		updatedAt: now
	};
	const savedId = metadata.id;
	if (isExisting) {
		await database.update(puzzles).set(values).where(eq(puzzles.id, savedId));
	} else {
		await database.insert(puzzles).values({
			id: savedId,
			kind: window.kind,
			status: metadata.status,
			opensAt: window.opensAt,
			closesAt: window.closesAt,
			themeId: metadata.themeId,
			themeLabel: metadata.themeLabel,
			era: metadata.era,
			difficulty: metadata.difficulty,
			updatedAt: now
		});
	}

	await database.delete(puzzleCards).where(eq(puzzleCards.puzzleId, savedId));
	await database
		.insert(puzzleCards)
		.values(snapshotRows(savedId, metadata.cards));
	return savedId;
}

function isCurrentlyOpen(
	window: ReturnType<typeof puzzleWindowForDate>,
	now: Date
) {
	return window.opensAt <= now && window.closesAt > now;
}

function assertCreationWindow(
	window: ReturnType<typeof puzzleWindowForDate>,
	now: Date
) {
	if (window.opensAt <= utcDayStart(now) && !isCurrentlyOpen(window, now)) {
		throw new PuzzleValidationError(
			'Only future or currently open puzzle windows can be changed.'
		);
	}
}

function validatedPuzzleWindow(
	kind: AdminPuzzleKind,
	date: string
): ReturnType<typeof puzzleWindowForDate> {
	try {
		return puzzleWindowForDate(kind, date);
	} catch (error) {
		if (error instanceof Error) throw new PuzzleValidationError(error.message);
		throw error;
	}
}

export async function generatePuzzleOperation(
	database: AppDatabase,
	kind: AdminPuzzleKind,
	date: string,
	now = new Date()
): Promise<{ puzzleId: UUID; themeLabel: string }> {
	const window = validatedPuzzleWindow(kind, date);
	assertCreationWindow(window, now);

	return await database.transaction(async transaction => {
		const bank = await availableCards(transaction);
		const nonYearOnlyBank = bank.filter(
			card => !needsYearComparison(card.precision)
		);
		const requiredCount = kind === 'daily' ? dailyCardCount : weeklyCardCount;
		const buckets = new Map<string, PuzzleCard[]>();
		for (const card of nonYearOnlyBank) {
			const era = eraOf(card.year);
			const key = `${card.area}:${era}`;
			const bucket = buckets.get(key) ?? [];
			bucket.push(card);
			buckets.set(key, bucket);
		}
		const eligibleBuckets = [...buckets.entries()].filter(
			([, bucket]) => bucket.length >= requiredCount
		);
		if (eligibleBuckets.length === 0) {
			throw new PuzzleValidationError(
				`The card bank needs at least ${requiredCount} active cards with images and month/day precision in one area and era.`
			);
		}

		const [bucketKey, bucket] = choose(eligibleBuckets);
		const [area, era] = bucketKey.split(':') as [
			PuzzleCard['area'],
			ReturnType<typeof eraOf>
		];
		const selected = sampleChronologically(bucket, requiredCount);
		const anchorIndex = Math.floor(selected.length / 2);
		const [anchor] = selected.splice(anchorIndex, 1);
		const orderedCards = [anchor!, ...shuffle(selected)];
		const themeLabel = `${titleCase(area)} · ${titleCase(era)}`;
		const themeId = `area:${area}:era:${era}`;
		const puzzleId = randomUUID() as UUID;

		const existing = await transaction
			.select({ id: puzzles.id, status: puzzles.status })
			.from(puzzles)
			.where(and(eq(puzzles.kind, kind), eq(puzzles.opensAt, window.opensAt)))
			.limit(1);
		const existingPuzzle = existing[0];
		const existingId = existingPuzzle?.id;
		if (existingPuzzle) {
			if (isCurrentlyOpen(window, now) && existingPuzzle.status !== 'draft') {
				throw new PuzzleValidationError(
					'The currently open published puzzle cannot be regenerated.'
				);
			}
			const [game] = await transaction
				.select({ id: playerGames.id })
				.from(playerGames)
				.where(eq(playerGames.puzzleId, existingPuzzle.id))
				.limit(1);
			if (game) {
				throw new PuzzleValidationError(
					'This puzzle already has player games and cannot be regenerated.'
				);
			}
		}

		const savedId = await persistPuzzle(
			transaction,
			window,
			{
				id: existingId ?? puzzleId,
				status: 'draft',
				themeId,
				themeLabel,
				era,
				difficulty: difficultyFor(orderedCards, bank),
				cards: orderedCards
			},
			now,
			existingPuzzle !== undefined
		);
		return { puzzleId: savedId, themeLabel };
	});
}

export async function createEmptyPuzzleDraftOperation(
	database: AppDatabase,
	kind: AdminPuzzleKind,
	date: string,
	now = new Date()
): Promise<{ puzzleId: UUID }> {
	const window = validatedPuzzleWindow(kind, date);
	assertCreationWindow(window, now);

	return await database.transaction(async transaction => {
		const [existingPuzzle] = await transaction
			.select({ id: puzzles.id })
			.from(puzzles)
			.where(and(eq(puzzles.kind, kind), eq(puzzles.opensAt, window.opensAt)))
			.limit(1);
		if (existingPuzzle) {
			throw new PuzzleValidationError(
				'A puzzle already exists for this date. Open it from the schedule to edit it.'
			);
		}

		const puzzleId = randomUUID() as UUID;
		await transaction.insert(puzzles).values({
			id: puzzleId,
			kind,
			status: 'draft',
			opensAt: window.opensAt,
			closesAt: window.closesAt,
			themeId: 'unconfigured',
			themeLabel: 'Untitled draft',
			era: 'mixed',
			difficulty: 'medium',
			updatedAt: now
		});
		return { puzzleId };
	});
}

function parsePuzzleInput(input: unknown): PuzzleInput {
	const parsed = puzzleInputSchema.safeParse(input);
	if (!parsed.success) {
		throw new PuzzleValidationError(
			parsed.error.issues[0]?.message ?? 'Puzzle details are invalid.'
		);
	}
	return parsed.data;
}

export async function savePuzzleOperation(
	database: AppDatabase,
	input: unknown,
	{
		now = new Date(),
		status = 'draft'
	}: { now?: Date; status?: 'draft' | 'published' } = {}
): Promise<{ puzzleId: UUID }> {
	const data = parsePuzzleInput(input);
	const window = validatedPuzzleWindow(data.kind, data.date);
	assertCreationWindow(window, now);

	return await database.transaction(async transaction => {
		const puzzleId = data.puzzleId as UUID;
		const [existingPuzzle] = await transaction
			.select()
			.from(puzzles)
			.where(eq(puzzles.id, puzzleId))
			.limit(1);
		if (
			!existingPuzzle ||
			existingPuzzle.kind !== data.kind ||
			existingPuzzle.opensAt.getTime() !== window.opensAt.getTime()
		) {
			throw new PuzzleValidationError('The selected puzzle no longer exists.');
		}
		if (isCurrentlyOpen(window, now) && existingPuzzle.status !== 'draft') {
			throw new PuzzleValidationError(
				'The currently open published puzzle cannot be changed.'
			);
		}

		const savedCards = await transaction
			.select({ cardId: puzzleCards.cardId })
			.from(puzzleCards)
			.where(eq(puzzleCards.puzzleId, puzzleId));
		const existingCardIds = new Set(savedCards.map(card => card.cardId));

		const [game] = await transaction
			.select({ id: playerGames.id })
			.from(playerGames)
			.where(eq(playerGames.puzzleId, puzzleId))
			.limit(1);
		if (game) {
			throw new PuzzleValidationError(
				'This puzzle has player games and can no longer be changed.'
			);
		}

		const cardIds = data.cardIds as UUID[];
		const selected = await transaction
			.select({
				cardId: cards.id,
				title: cards.title,
				description: cards.description,
				summary: cards.summary,
				year: cards.year,
				month: cards.month,
				day: cards.day,
				precision: cards.precision,
				approximate: cards.approximate,
				area: cards.area,
				sitelinks: cards.sitelinks,
				wikidataItem: cards.wikidataItem,
				imageId: images.id,
				imageAuthor: images.author,
				imageLicense: images.license,
				imageSourceUrl: images.sourceUrl,
				retiredAt: cards.retiredAt
			})
			.from(cards)
			.innerJoin(images, eq(cards.imageId, images.id))
			.where(inArray(cards.id, cardIds));
		if (selected.length !== cardIds.length) {
			throw new PuzzleValidationError(
				'Every selected card must still be in the bank and have an image.'
			);
		}
		const cardsById = new Map(selected.map(card => [card.cardId, card]));
		const orderedCards = cardIds.map(cardId => {
			const card = cardsById.get(cardId)!;
			return { ...card, imageId: card.imageId as UUID };
		});
		if (
			orderedCards.some(
				card => card.retiredAt !== null && !existingCardIds.has(card.cardId)
			)
		) {
			throw new PuzzleValidationError(
				'Retired cards cannot be added to a puzzle. Replace them with active cards.'
			);
		}

		if (
			orderedCards.some(
				card => card.area !== data.area || eraOf(card.year) !== data.era
			)
		) {
			throw new PuzzleValidationError(
				'Every selected card must match the chosen area and era.'
			);
		}

		const themeLabel = `${titleCase(data.area)} · ${titleCase(data.era)}`;
		const bank = await availableCards(transaction);
		const savedId = await persistPuzzle(
			transaction,
			window,
			{
				id: puzzleId,
				status,
				themeId: `area:${data.area}:era:${data.era}`,
				themeLabel,
				era: data.era,
				difficulty: difficultyFor(orderedCards, bank),
				cards: orderedCards
			},
			now,
			true
		);
		return { puzzleId: savedId };
	});
}

export async function publishPuzzleOperation(
	database: AppDatabase,
	puzzleId: UUID,
	now = new Date()
): Promise<void> {
	await database.transaction(async transaction => {
		const [puzzle] = await transaction
			.select({ status: puzzles.status, closesAt: puzzles.closesAt })
			.from(puzzles)
			.where(eq(puzzles.id, puzzleId))
			.limit(1);
		if (!puzzle) {
			throw new PuzzleValidationError('The selected puzzle no longer exists.');
		}
		if (puzzle.status === 'published') {
			throw new PuzzleValidationError('This puzzle is already published.');
		}
		if (puzzle.closesAt <= now) {
			throw new PuzzleValidationError(
				'This puzzle window has closed and cannot be published.'
			);
		}

		const savedCards = await transaction
			.select({ role: puzzleCards.role })
			.from(puzzleCards)
			.where(eq(puzzleCards.puzzleId, puzzleId));
		if (
			!savedCards.some(card => card.role === 'anchor') ||
			!savedCards.some(card => card.role === 'hand')
		) {
			throw new PuzzleValidationError(
				'Add a starting card and at least one hand card before publishing.'
			);
		}

		const [game] = await transaction
			.select({ id: playerGames.id })
			.from(playerGames)
			.where(eq(playerGames.puzzleId, puzzleId))
			.limit(1);
		if (game) {
			throw new PuzzleValidationError(
				'This puzzle already has player games and cannot be published.'
			);
		}

		await transaction
			.update(puzzles)
			.set({ status: 'published', updatedAt: now })
			.where(
				and(
					eq(puzzles.id, puzzleId),
					inArray(puzzles.status, ['draft', 'scheduled'])
				)
			);
	});
}
