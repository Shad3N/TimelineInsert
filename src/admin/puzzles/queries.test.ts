import { beforeEach, describe, expect, it } from 'vitest';

import { cardIdFor } from '@/card-bank/card-id';
import { cards, images, puzzles } from '@/database/schema';
import { type AppDatabase, createTestDatabase } from '@/database/test-database';
import type { WikidataId } from '@/types';

import { getPuzzleEditorData, listPuzzleSchedule } from './queries';

let database: AppDatabase;

beforeEach(async () => {
	database = await createTestDatabase();
});

describe('listPuzzleSchedule', () => {
	it('includes the currently open weekly puzzle even when its Sunday was earlier this week', async () => {
		const id = '00000000-0000-4000-8000-000000000001';
		await database.insert(puzzles).values({
			id,
			kind: 'weekly',
			status: 'published',
			opensAt: new Date('2026-01-04T00:00:00.000Z'),
			closesAt: new Date('2026-01-11T00:00:00.000Z'),
			themeId: 'area:history:era:medieval',
			themeLabel: 'History · Medieval',
			era: 'medieval',
			difficulty: 'hard'
		});

		const schedule = await listPuzzleSchedule(
			database,
			new Date('2026-01-05T12:00:00.000Z')
		);

		expect(schedule.weekly[0]).toMatchObject({
			id,
			date: '2026-01-04',
			status: 'published',
			themeLabel: 'History · Medieval'
		});
		expect(schedule.weekly[0]?.opensAt).toEqual(
			new Date('2026-01-04T00:00:00.000Z')
		);
	});
});

describe('getPuzzleEditorData', () => {
	it('includes image credit for rendering game-card drag previews', async () => {
		const imageId = '00000000-0000-4000-8000-000000000001';
		const item = 'Q1' as WikidataId;
		const dateSource = { type: 'item', property: 'P585' } as const;
		await database.insert(images).values({
			id: imageId,
			data: Buffer.from([1]),
			author: 'Author',
			license: 'Public domain',
			sourceUrl: 'https://commons.example/A.jpg',
			commonsFile: 'A.jpg'
		});
		await database.insert(cards).values({
			id: cardIdFor(item, dateSource),
			title: 'Ancient event',
			year: 100,
			precision: 'year',
			area: 'history',
			wikidataItem: item,
			dateSource,
			imageId
		});

		const data = await getPuzzleEditorData(database);

		expect(data?.candidates[0]).toMatchObject({
			title: 'Ancient event',
			date: {
				year: 100,
				precision: 'year',
				approximate: false
			},
			image: {
				id: imageId,
				author: 'Author',
				license: 'Public domain',
				sourceUrl: 'https://commons.example/A.jpg'
			}
		});
	});
});
