import { randomInt, randomUUID } from 'node:crypto';

import { and, asc, eq, gt, isNull, lte } from 'drizzle-orm';
import { z } from 'zod';

import { cards, images, puzzleCards, puzzles } from '@/database/schema';
import type { AppDatabase } from '@/database/test-database';
import type { UUID } from '@/types';

const demoCardCount = 6;
const uuidSchema = z.uuid();

function parseUuid(value: string): UUID {
	const result = uuidSchema.safeParse(value);
	if (!result.success) throw new Error('An imported image has an invalid ID.');
	return result.data as UUID;
}

function utcDayWindow(now: Date) {
	const opensAt = new Date(
		Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
	);
	return {
		opensAt,
		closesAt: new Date(opensAt.getTime() + 86_400_000)
	};
}

function sampleCards<T>(cards: T[]) {
	return Array.from({ length: demoCardCount }, (_, index) => {
		const position = Math.floor(
			(index * (cards.length - 1)) / (demoCardCount - 1)
		);
		return cards[position]!;
	});
}

function shuffle<T>(items: T[]) {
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

export async function createLocalDemoPuzzle(
	database: AppDatabase,
	now = new Date()
) {
	const { opensAt, closesAt } = utcDayWindow(now);

	return await database.transaction(async transaction => {
		const activePuzzles = await transaction
			.select({ id: puzzles.id })
			.from(puzzles)
			.where(
				and(
					eq(puzzles.kind, 'daily'),
					eq(puzzles.status, 'published'),
					lte(puzzles.opensAt, now),
					gt(puzzles.closesAt, now)
				)
			)
			.limit(2);
		if (activePuzzles.length > 1) {
			throw new Error(
				'More than one published daily puzzle is currently open.'
			);
		}
		const activePuzzle = activePuzzles[0];
		if (activePuzzle) {
			return { status: 'already-active' as const, puzzleId: activePuzzle.id };
		}

		const [existingDaily] = await transaction
			.select({ id: puzzles.id })
			.from(puzzles)
			.where(and(eq(puzzles.kind, 'daily'), eq(puzzles.opensAt, opensAt)))
			.limit(1);
		if (existingDaily) {
			throw new Error(
				'A daily puzzle already exists for today but is not currently open.'
			);
		}

		const availableCards = await transaction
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
				wikidataItem: cards.wikidataItem,
				imageId: images.id,
				imageAuthor: images.author,
				imageLicense: images.license,
				imageSourceUrl: images.sourceUrl
			})
			.from(cards)
			.innerJoin(images, eq(cards.imageId, images.id))
			.where(isNull(cards.retiredAt))
			.orderBy(
				asc(cards.year),
				asc(cards.month),
				asc(cards.day),
				asc(cards.id)
			);
		if (availableCards.length < demoCardCount) {
			throw new Error(
				`Need at least ${demoCardCount} active cards with images to seed a local puzzle; found ${availableCards.length}.`
			);
		}

		const selectedCards = sampleCards(availableCards);
		const anchor = selectedCards.splice(Math.floor(demoCardCount / 2), 1)[0]!;
		const dealtCards = shuffle(selectedCards);
		const puzzleId = randomUUID();

		await transaction.insert(puzzles).values({
			id: puzzleId,
			kind: 'daily',
			status: 'published',
			opensAt,
			closesAt,
			themeId: anchor.wikidataItem,
			themeLabel: 'Local development puzzle',
			era: 'mixed',
			yearOnly: true,
			difficulty: 'medium'
		});

		await transaction.insert(puzzleCards).values([
			{
				id: randomUUID(),
				puzzleId,
				cardId: anchor.cardId,
				position: 0,
				role: 'anchor',
				title: anchor.title,
				description: anchor.description,
				summary: anchor.summary,
				year: anchor.year,
				month: anchor.month,
				day: anchor.day,
				precision: anchor.precision,
				approximate: anchor.approximate,
				imageId: parseUuid(anchor.imageId),
				imageAuthor: anchor.imageAuthor,
				imageLicense: anchor.imageLicense,
				imageSourceUrl: anchor.imageSourceUrl
			},
			...dealtCards.map((card, index) => ({
				id: randomUUID(),
				puzzleId,
				cardId: card.cardId,
				position: index + 1,
				role: 'hand' as const,
				title: card.title,
				description: card.description,
				summary: card.summary,
				year: card.year,
				month: card.month,
				day: card.day,
				precision: card.precision,
				approximate: card.approximate,
				imageId: parseUuid(card.imageId),
				imageAuthor: card.imageAuthor,
				imageLicense: card.imageLicense,
				imageSourceUrl: card.imageSourceUrl
			}))
		]);

		return { status: 'created' as const, puzzleId, closesAt };
	});
}
