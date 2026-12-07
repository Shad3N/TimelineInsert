import type { PlayerIdentity } from '@/auth/session';
import { cards, images, puzzleCards, puzzles, user } from '@/database/schema';
import { createTestDatabase } from '@/database/test-database';

export const puzzleId = '00000000-0000-4000-8000-000000000001';
export const anchorCardId = '00000000-0000-4000-8000-000000000002';
export const handCardId = '00000000-0000-4000-8000-000000000003';
export const anchorPuzzleCardId = '00000000-0000-4000-8000-000000000004';
export const handPuzzleCardId = '00000000-0000-4000-8000-000000000005';
export const imageId = '00000000-0000-4000-8000-000000000006';
export const player: PlayerIdentity = { id: 'guest-player', isAnonymous: true };

/** A fresh test database holding one published daily puzzle, open on 7 December 2026, with an anchor and one hand card, and the guest `player`. */
export async function seedPuzzle() {
	const database = await createTestDatabase();
	await database.insert(images).values({
		id: imageId,
		data: Buffer.from([1, 2, 3]),
		author: 'Artist',
		license: 'Public domain',
		sourceUrl: 'https://commons.wikimedia.org/wiki/File:History.jpg',
		commonsFile: 'History.jpg'
	});
	await database.insert(cards).values([
		{
			id: anchorCardId,
			title: 'Anchor',
			year: 1000,
			precision: 'year',
			approximate: false,
			area: 'history',
			sitelinks: 100,
			wikidataItem: 'Q1000',
			dateSource: { type: 'item', property: 'P585' },
			imageId
		},
		{
			id: handCardId,
			title: 'Later event',
			year: 1100,
			precision: 'year',
			approximate: false,
			area: 'history',
			sitelinks: 100,
			wikidataItem: 'Q1100',
			dateSource: { type: 'item', property: 'P585' },
			imageId
		}
	]);
	await database.insert(user).values({
		id: player.id,
		name: 'Guest',
		email: 'guest@example.com',
		emailVerified: false,
		createdAt: new Date('2026-12-07T09:00:00.000Z'),
		updatedAt: new Date('2026-12-07T09:00:00.000Z'),
		isAnonymous: true
	});
	await database.insert(puzzles).values({
		id: puzzleId,
		kind: 'daily',
		status: 'published',
		opensAt: new Date('2026-12-07T00:00:00.000Z'),
		closesAt: new Date('2026-12-08T00:00:00.000Z'),
		themeId: 'Q100',
		themeLabel: 'History',
		era: 'medieval',
		difficulty: 'easy'
	});
	await database.insert(puzzleCards).values([
		{
			id: anchorPuzzleCardId,
			puzzleId,
			cardId: anchorCardId,
			position: 0,
			role: 'anchor',
			title: 'Anchor',
			year: 1000,
			precision: 'year',
			approximate: false,
			imageId,
			imageAuthor: 'Artist',
			imageLicense: 'Public domain',
			imageSourceUrl: 'https://commons.wikimedia.org/wiki/File:History.jpg'
		},
		{
			id: handPuzzleCardId,
			puzzleId,
			cardId: handCardId,
			position: 1,
			role: 'hand',
			title: 'Later event',
			year: 1100,
			precision: 'year',
			approximate: false,
			imageId,
			imageAuthor: 'Artist',
			imageLicense: 'Public domain',
			imageSourceUrl: 'https://commons.wikimedia.org/wiki/File:History.jpg'
		}
	]);
	return database;
}
