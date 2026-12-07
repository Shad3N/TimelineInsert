import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { cards, images, puzzleCards, puzzles } from '@/database/schema';
import { createTestDatabase } from '@/database/test-database';
import type { WikidataId } from '@/types';

import { isLocalDatabaseUrl } from '../card-bank/script-database';
import { createLocalDemoPuzzle } from './create-local-demo-puzzle';

async function seedCardBank() {
	const database = await createTestDatabase();
	await database.insert(images).values({
		id: '00000000-0000-4000-8000-000000000001',
		data: Buffer.from([1, 2, 3]),
		author: 'Artist',
		license: 'Public domain',
		sourceUrl: 'https://commons.wikimedia.org/wiki/File:History.jpg',
		commonsFile: 'History.jpg'
	});
	await database.insert(cards).values(
		Array.from({ length: 6 }, (_, index) => ({
			id: randomUUID(),
			title: `Event ${index + 1}`,
			year: 1000 + index * 100,
			precision: 'year' as const,
			approximate: false,
			area: 'history' as const,
			sitelinks: 100,
			wikidataItem: `Q${1000 + index}` as WikidataId,
			dateSource: { type: 'item' as const, property: 'P585' as const },
			imageId: '00000000-0000-4000-8000-000000000001'
		}))
	);
	return database;
}

describe('local demo puzzle seed', () => {
	it('creates one active daily puzzle and is safe to rerun', async () => {
		const database = await seedCardBank();
		const now = new Date('2026-12-07T11:00:00.000Z');

		const result = await createLocalDemoPuzzle(database, now);
		expect(result.status).toBe('created');
		if (result.status !== 'created') throw new Error('Expected a new puzzle.');

		const [puzzle] = await database
			.select()
			.from(puzzles)
			.where(eq(puzzles.id, result.puzzleId));
		expect(puzzle?.status).toBe('published');
		expect(puzzle?.opensAt).toEqual(new Date('2026-12-07T00:00:00.000Z'));
		expect(puzzle?.closesAt).toEqual(new Date('2026-12-08T00:00:00.000Z'));

		const snapshotCards = await database
			.select()
			.from(puzzleCards)
			.where(eq(puzzleCards.puzzleId, result.puzzleId));
		expect(snapshotCards).toHaveLength(6);
		expect(snapshotCards.filter(card => card.role === 'anchor')).toHaveLength(
			1
		);
		expect(snapshotCards.filter(card => card.role === 'hand')).toHaveLength(5);

		const repeatedResult = await createLocalDemoPuzzle(database, now);
		expect(repeatedResult).toEqual({
			status: 'already-active',
			puzzleId: result.puzzleId
		});
	});

	it('requires enough active cards with images', async () => {
		const database = await createTestDatabase();

		await expect(
			createLocalDemoPuzzle(database, new Date('2026-12-07T11:00:00.000Z'))
		).rejects.toThrow('Need at least 6 active cards with images');
	});

	it('allows only local database URLs for the seed command', () => {
		expect(isLocalDatabaseUrl('file:../timelineinsert-local.db')).toBe(true);
		expect(isLocalDatabaseUrl('http://127.0.0.1:8080')).toBe(true);
		expect(isLocalDatabaseUrl('http://localhost:8080')).toBe(true);
		expect(isLocalDatabaseUrl('libsql://db.turso.io')).toBe(false);
	});
});
