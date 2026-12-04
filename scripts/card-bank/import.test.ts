import { eq } from 'drizzle-orm';
import { describe, expect, it, vi } from 'vitest';

import type { BankCard } from '@/card-bank/bank-file';
import { cards, images } from '@/database/schema';
import { createTestDatabase } from '@/database/test-database';
import type { WikidataId } from '@/types';
import type { CatalogueEntry } from '@/wikidata/catalogue-types';

import { importBank } from './import-bank';

function bankCard(item: WikidataId): BankCard {
	return {
		wikidataItem: item,
		dateSource: { type: 'item', property: 'P585' },
		title: `Card ${item}`,
		area: 'history',
		commonsFile: `${item}.jpg`,
		wikipediaTitle: `Article_${item}`
	};
}

function catalogueEntry(item: WikidataId): CatalogueEntry {
	return {
		item,
		dateSource: { type: 'item', property: 'P585' },
		label: `Label ${item}`,
		title: `Template ${item}`,
		description: `Description ${item}`,
		date: {
			year: 1815,
			month: 6,
			day: 18,
			precision: 'day',
			approximate: false
		},
		imageFileName: `${item}.jpg`,
		sitelinks: 120
	};
}

function fakeDependencies(freeImages = true) {
	return {
		fetchEntries: vi.fn(async (items: WikidataId[]) =>
			items.map(catalogueEntry)
		),
		fetchImage: vi.fn(async (file: string) =>
			freeImages
				? {
						image: {
							thumbUrl: `https://upload.example/${file}`,
							author: 'Author',
							license: 'CC BY-SA 4.0',
							sourceUrl: `https://commons.example/${file}`
						},
						webp: Buffer.from(file)
					}
				: null
		)
	};
}

describe('importBank', () => {
	it('inserts cards with their dates and images', async () => {
		const database = await createTestDatabase();
		const summary = await importBank(
			database,
			[bankCard('Q1'), bankCard('Q2')],
			fakeDependencies()
		);

		expect(summary).toMatchObject({ inserted: 2, updated: 0, retired: 0 });
		const [row] = await database
			.select()
			.from(cards)
			.where(eq(cards.wikidataItem, 'Q1'));
		expect(row).toMatchObject({
			title: 'Card Q1',
			description: 'Description Q1',
			year: 1815,
			month: 6,
			day: 18,
			precision: 'day',
			sitelinks: 120,
			wikipediaTitle: 'Article_Q1',
			retiredAt: null
		});
		expect(await database.select().from(images)).toHaveLength(2);
	});

	it('changes nothing and downloads nothing when run again', async () => {
		const database = await createTestDatabase();
		const input = [bankCard('Q1'), bankCard('Q2')];
		await importBank(database, input, fakeDependencies());
		const dependencies = fakeDependencies();

		const before = await database.select().from(cards);

		const summary = await importBank(database, input, dependencies);

		expect(summary).toMatchObject({
			inserted: 0,
			updated: 0,
			unchanged: 2,
			retired: 0
		});
		expect(dependencies.fetchImage).not.toHaveBeenCalled();
		expect(await database.select().from(images)).toHaveLength(2);
		expect(await database.select().from(cards)).toEqual(before);
	});

	it('updates only the cards that changed', async () => {
		const database = await createTestDatabase();
		await importBank(
			database,
			[bankCard('Q1'), bankCard('Q2')],
			fakeDependencies()
		);

		const summary = await importBank(
			database,
			[{ ...bankCard('Q1'), title: 'Renamed' }, bankCard('Q2')],
			fakeDependencies()
		);

		expect(summary).toMatchObject({ inserted: 0, updated: 1, unchanged: 1 });
		const [row] = await database
			.select()
			.from(cards)
			.where(eq(cards.wikidataItem, 'Q1'));
		expect(row?.title).toBe('Renamed');
	});

	it('counts a retired card that returns as updated', async () => {
		const database = await createTestDatabase();
		await importBank(
			database,
			[bankCard('Q1'), bankCard('Q2')],
			fakeDependencies()
		);
		await importBank(database, [bankCard('Q1')], fakeDependencies());

		const summary = await importBank(
			database,
			[bankCard('Q1'), bankCard('Q2')],
			fakeDependencies()
		);

		expect(summary).toMatchObject({ updated: 1, unchanged: 1 });
		const [row] = await database
			.select()
			.from(cards)
			.where(eq(cards.wikidataItem, 'Q2'));
		expect(row?.retiredAt).toBeNull();
	});

	it('skips a card whose image is not free', async () => {
		const database = await createTestDatabase();
		const summary = await importBank(
			database,
			[bankCard('Q1')],
			fakeDependencies(false)
		);

		expect(summary.skipped).toEqual([
			{ item: 'Q1', reason: 'image is not freely licensed' }
		]);
		expect(await database.select().from(cards)).toHaveLength(0);
	});

	it('skips a card whose image download fails and keeps the others', async () => {
		const database = await createTestDatabase();
		const dependencies = fakeDependencies();
		const working = dependencies.fetchImage.getMockImplementation();
		dependencies.fetchImage.mockImplementation(async (file: string) => {
			if (file === 'Q2.jpg') {
				throw new Error('ECONNRESET');
			}
			return await working!(file);
		});

		const summary = await importBank(
			database,
			[bankCard('Q1'), bankCard('Q2')],
			dependencies
		);

		expect(summary.inserted).toBe(1);
		expect(summary.skipped).toEqual([
			{ item: 'Q2', reason: 'image download failed: Error: ECONNRESET' }
		]);
		expect(await database.select().from(images)).toHaveLength(1);
	});

	it('skips a card whose date is gone from Wikidata', async () => {
		const database = await createTestDatabase();
		const dependencies = fakeDependencies();
		dependencies.fetchEntries.mockResolvedValue([]);

		const summary = await importBank(database, [bankCard('Q1')], dependencies);

		expect(summary.skipped).toEqual([
			{ item: 'Q1', reason: 'date not found on Wikidata' }
		]);
	});

	it('retires a card removed from the file without deleting it', async () => {
		const database = await createTestDatabase();
		await importBank(
			database,
			[bankCard('Q1'), bankCard('Q2')],
			fakeDependencies()
		);

		const summary = await importBank(
			database,
			[bankCard('Q1')],
			fakeDependencies()
		);

		expect(summary.retired).toBe(1);
		const [row] = await database
			.select()
			.from(cards)
			.where(eq(cards.wikidataItem, 'Q2'));
		expect(row?.retiredAt).toBeInstanceOf(Date);
	});
});
