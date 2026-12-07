import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import {
	cards,
	images,
	playerGameEvents,
	playerGames,
	puzzleCards,
	puzzles,
	user
} from '@/database/schema';
import { createTestDatabase } from '@/database/test-database';

const anchorImage = {
	id: '00000000-0000-4000-8000-000000000001',
	data: Buffer.from([1, 2, 3]),
	author: 'Artist A',
	license: 'Public domain',
	sourceUrl: 'https://commons.wikimedia.org/wiki/File:Anchor.jpg',
	commonsFile: 'Anchor.jpg'
} as const;

const handImage = {
	...anchorImage,
	id: '00000000-0000-4000-8000-000000000002',
	commonsFile: 'Hand.jpg'
} as const;

const anchorCard = {
	id: '00000000-0000-4000-8000-000000000003',
	title: 'Anchor event',
	year: 1000,
	precision: 'year',
	approximate: false,
	area: 'history',
	sitelinks: 100,
	wikidataItem: 'Q1000',
	dateSource: { type: 'item', property: 'P585' },
	imageId: anchorImage.id
} as const;

const handCard = {
	...anchorCard,
	id: '00000000-0000-4000-8000-000000000004',
	title: 'Hand event',
	year: 1100,
	wikidataItem: 'Q1100',
	imageId: handImage.id
} as const;

async function seedGame(
	database: Awaited<ReturnType<typeof createTestDatabase>>
) {
	await database.insert(images).values([anchorImage, handImage]);
	await database.insert(cards).values([anchorCard, handCard]);
	await database.insert(user).values({
		id: 'guest-player',
		name: 'Guest',
		email: 'guest@example.com',
		emailVerified: false,
		createdAt: new Date('2026-12-07T10:00:00.000Z'),
		updatedAt: new Date('2026-12-07T10:00:00.000Z'),
		isAnonymous: true
	});

	const opensAt = new Date('2026-12-07T00:00:00.000Z');
	await database.insert(puzzles).values({
		id: '00000000-0000-4000-8000-000000000005',
		kind: 'daily',
		status: 'published',
		opensAt,
		closesAt: new Date('2026-12-08T00:00:00.000Z'),
		themeId: 'Q100',
		themeLabel: 'History',
		era: 'medieval',
		difficulty: 'easy'
	});
	await database.insert(puzzleCards).values([
		{
			id: '00000000-0000-4000-8000-000000000006',
			puzzleId: '00000000-0000-4000-8000-000000000005',
			cardId: anchorCard.id,
			position: 0,
			role: 'anchor',
			title: 'Anchor event snapshot',
			year: 1000,
			precision: 'year',
			approximate: false,
			imageId: anchorImage.id,
			imageAuthor: anchorImage.author,
			imageLicense: anchorImage.license,
			imageSourceUrl: anchorImage.sourceUrl
		},
		{
			id: '00000000-0000-4000-8000-000000000007',
			puzzleId: '00000000-0000-4000-8000-000000000005',
			cardId: handCard.id,
			position: 1,
			role: 'hand',
			title: 'Hand event snapshot',
			year: 1100,
			precision: 'year',
			approximate: false,
			imageId: handImage.id,
			imageAuthor: handImage.author,
			imageLicense: handImage.license,
			imageSourceUrl: handImage.sourceUrl
		}
	]);
	await database.insert(playerGames).values({
		id: '00000000-0000-4000-8000-000000000008',
		playerId: 'guest-player',
		playerType: 'guest',
		puzzleId: '00000000-0000-4000-8000-000000000005',
		status: 'completed',
		startedAt: new Date('2026-12-07T10:00:00.000Z'),
		finishedAt: new Date('2026-12-07T10:00:30.000Z'),
		score: 5,
		scoreBreakdown: {
			placed: { count: 1, pointsEach: 3, subtotal: 3 },
			cardDifficulty: { count: 1, subtotal: 2 },
			mistakes: { count: 0, pointsEach: -1, subtotal: 0 },
			fast: { count: 0, pointsEach: 1, subtotal: 0 },
			veryFast: { count: 0, pointsEach: 2, subtotal: 0 },
			total: 5
		},
		cardsPlaced: 1,
		mistakeCardCount: 0,
		durationMilliseconds: 30_000
	});
	await database.insert(playerGameEvents).values([
		{
			id: '00000000-0000-4000-8000-000000000009',
			gameId: '00000000-0000-4000-8000-000000000008',
			sequence: 1,
			type: 'card_revealed',
			puzzleCardId: '00000000-0000-4000-8000-000000000007',
			occurredAt: new Date('2026-12-07T10:00:10.000Z')
		},
		{
			id: '00000000-0000-4000-8000-000000000010',
			gameId: '00000000-0000-4000-8000-000000000008',
			sequence: 2,
			type: 'placement_attempted',
			puzzleCardId: '00000000-0000-4000-8000-000000000007',
			attemptNumber: 1,
			gapIndex: 1,
			isCorrect: true,
			elapsedMilliseconds: 20_000,
			scoreDelta: 5,
			occurredAt: new Date('2026-12-07T10:00:30.000Z')
		}
	]);
}

describe('played game schema', () => {
	it('stores puzzle snapshots and the ordered events of a completed game', async () => {
		const database = await createTestDatabase();
		await seedGame(database);

		const [snapshot] = await database
			.select()
			.from(puzzleCards)
			.where(eq(puzzleCards.id, '00000000-0000-4000-8000-000000000007'));
		const events = await database
			.select()
			.from(playerGameEvents)
			.where(
				eq(playerGameEvents.gameId, '00000000-0000-4000-8000-000000000008')
			)
			.orderBy(playerGameEvents.sequence);
		const [game] = await database.select().from(playerGames);

		expect(snapshot?.title).toBe('Hand event snapshot');
		expect(snapshot?.imageAuthor).toBe('Artist A');
		expect(game?.durationMilliseconds).toBe(30_000);
		expect(events.map(({ type }) => type)).toEqual([
			'card_revealed',
			'placement_attempted'
		]);
		expect(events[1]?.scoreDelta).toBe(5);
	});

	it('allows only one play per player and puzzle', async () => {
		const database = await createTestDatabase();
		await seedGame(database);

		await expect(
			database.insert(playerGames).values({
				id: '00000000-0000-4000-8000-000000000011',
				playerId: 'guest-player',
				playerType: 'guest',
				puzzleId: '00000000-0000-4000-8000-000000000005'
			})
		).rejects.toThrow();
	});

	it('keeps guest game history and events after the guest account is deleted', async () => {
		const database = await createTestDatabase();
		await seedGame(database);
		await database.delete(user).where(eq(user.id, 'guest-player'));

		const [game] = await database.select().from(playerGames);
		const events = await database.select().from(playerGameEvents);

		expect(game?.playerId).toBeNull();
		expect(game?.playerType).toBe('guest');
		expect(events).toHaveLength(2);
	});
});
