import { beforeEach, describe, expect, it } from 'vitest';

import { defaultCardFilters } from '@/admin/cards/filters';
import type { CardFilters } from '@/admin/cards/filters';
import { getCard, listCards } from '@/admin/cards/queries';
import { cardIdFor } from '@/card-bank/card-id';
import { cards, images } from '@/database/schema';
import { type AppDatabase, createTestDatabase } from '@/database/test-database';
import type { WikidataId } from '@/types';

let database: AppDatabase;

type Seed = {
	n: number;
	title: string;
	year: number;
	month?: number;
	day?: number;
	sitelinks?: number;
	retired?: boolean;
};

async function seed(rows: Seed[]) {
	await database.insert(cards).values(
		rows.map(row => {
			const item = `Q${row.n}` as WikidataId;
			const dateSource = { type: 'item', property: 'P585' } as const;
			return {
				id: cardIdFor(item, dateSource),
				title: row.title,
				year: row.year,
				month: row.month ?? null,
				day: row.day ?? null,
				precision: row.day ? ('day' as const) : ('year' as const),
				area: 'history' as const,
				sitelinks: row.sitelinks ?? row.n,
				wikidataItem: item,
				dateSource,
				retiredAt: row.retired ? new Date() : null
			};
		})
	);
}

function filters(partial: Partial<CardFilters>): CardFilters {
	return { ...defaultCardFilters, ...partial };
}

beforeEach(async () => {
	database = await createTestDatabase();
});

describe('listCards', () => {
	it('pages by 25 and counts every match', async () => {
		await seed(
			Array.from({ length: 30 }, (_, index) => ({
				n: index + 1,
				title: `Card ${index + 1}`,
				year: 1000 + index
			}))
		);
		const result = await listCards(database, filters({ page: 2 }));
		expect(result.total).toBe(30);
		expect(result.rows).toHaveLength(5);
	});

	it('sorts by sitelinks, highest first, by default', async () => {
		await seed([
			{ n: 1, title: 'Low', year: 1, sitelinks: 5 },
			{ n: 2, title: 'High', year: 2, sitelinks: 50 }
		]);
		const { rows } = await listCards(database, defaultCardFilters);
		expect(rows.map(row => row.title)).toEqual(['High', 'Low']);
	});

	it('searches titles case-insensitively', async () => {
		await seed([
			{ n: 1, title: 'Battle of Waterloo', year: 1815 },
			{ n: 2, title: 'Battle of Hastings', year: 1066 }
		]);
		const { rows } = await listCards(database, filters({ q: 'waterloo' }));
		expect(rows.map(row => row.title)).toEqual(['Battle of Waterloo']);
	});

	it('treats SQL wildcards in the search literally', async () => {
		await seed([
			{ n: 1, title: '100% Pure', year: 2000 },
			{ n: 2, title: 'Plain', year: 2001 },
			{ n: 3, title: 'Snake_case', year: 2002 }
		]);
		expect(
			(await listCards(database, filters({ q: '%' }))).rows.map(
				row => row.title
			)
		).toEqual(['100% Pure']);
		expect(
			(await listCards(database, filters({ q: '_' }))).rows.map(
				row => row.title
			)
		).toEqual(['Snake_case']);
	});

	it('finds a title starting with a non-ASCII capital as typed', async () => {
		await seed([{ n: 1, title: 'Émile Zola is born', year: 1840 }]);
		const { rows } = await listCards(database, filters({ q: 'Émile' }));
		expect(rows.map(row => row.title)).toEqual(['Émile Zola is born']);
	});

	it('pages through cards with equal sort values without repeats', async () => {
		await seed(
			Array.from({ length: 30 }, (_, index) => ({
				n: index + 1,
				title: 'Same title',
				year: 1000,
				sitelinks: 10
			}))
		);
		const ids = new Set<string>();
		for (const sort of ['sitelinks', 'title', 'date'] as const) {
			ids.clear();
			for (const page of [1, 2]) {
				for (const row of (await listCards(database, filters({ sort, page })))
					.rows) {
					ids.add(row.id);
				}
			}
			expect(ids.size).toBe(30);
		}
	});

	it('filters by era', async () => {
		await seed([
			{ n: 1, title: 'Ancient', year: 499 },
			{ n: 2, title: 'Medieval start', year: 500 },
			{ n: 3, title: 'Medieval end', year: 1499 },
			{ n: 4, title: 'Early modern', year: 1500 }
		]);
		const { rows } = await listCards(database, filters({ era: 'medieval' }));
		expect(rows.map(row => row.title).toSorted()).toEqual([
			'Medieval end',
			'Medieval start'
		]);
	});

	it('hides retired cards unless asked', async () => {
		await seed([
			{ n: 1, title: 'Active', year: 1 },
			{ n: 2, title: 'Retired', year: 2, retired: true }
		]);
		const titles = async (status: CardFilters['status']) =>
			(await listCards(database, filters({ status }))).rows
				.map(row => row.title)
				.toSorted();
		expect(await titles('active')).toEqual(['Active']);
		expect(await titles('retired')).toEqual(['Retired']);
		expect(await titles('all')).toEqual(['Active', 'Retired']);
	});

	it('sorts by date, earliest first, using month and day', async () => {
		await seed([
			{ n: 1, title: 'Late June', year: 1815, month: 6, day: 18 },
			{ n: 2, title: 'BCE', year: -490 },
			{ n: 3, title: 'Early June', year: 1815, month: 6, day: 1 }
		]);
		const { rows } = await listCards(database, filters({ sort: 'date' }));
		expect(rows.map(row => row.title)).toEqual([
			'BCE',
			'Early June',
			'Late June'
		]);
	});

	it('returns the date and the retirement of each row', async () => {
		await seed([{ n: 1, title: 'One', year: 1815, month: 6, day: 18 }]);
		const [row] = (await listCards(database, defaultCardFilters)).rows;
		expect(row).toMatchObject({
			title: 'One',
			date: { year: 1815, month: 6, day: 18, precision: 'day' },
			retired: false
		});
	});
});

describe('getCard', () => {
	it('returns the card with its image credit', async () => {
		await database.insert(images).values({
			id: '00000000-0000-4000-8000-000000000001',
			data: Buffer.from([1]),
			author: 'Author',
			license: 'Public domain',
			sourceUrl: 'https://commons.example/A.jpg',
			commonsFile: 'A.jpg'
		});
		await seed([{ n: 1, title: 'One', year: 1 }]);
		const id = cardIdFor('Q1', { type: 'item', property: 'P585' });
		await database
			.update(cards)
			.set({ imageId: '00000000-0000-4000-8000-000000000001' });

		const card = await getCard(database, id);

		expect(card).toMatchObject({
			title: 'One',
			image: { author: 'Author', commonsFile: 'A.jpg' }
		});
	});

	it('returns null for an unknown or malformed id', async () => {
		expect(
			await getCard(database, '00000000-0000-4000-8000-000000000000')
		).toBeNull();
		expect(await getCard(database, 'nope')).toBeNull();
	});
});
