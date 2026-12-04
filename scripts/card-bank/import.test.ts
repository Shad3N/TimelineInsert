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
		),
		fetchLeads: vi.fn(
			async (titles: string[]) =>
				new Map(titles.map(title => [title, `Lead of ${title}`]))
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

		expect(summary).toMatchObject({ inserted: 2, updated: 0 });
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
			summary: 'Lead of Article_Q1',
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
			unchanged: 2
		});
		expect(dependencies.fetchImage).not.toHaveBeenCalled();
		expect(await database.select().from(images)).toHaveLength(2);
		expect(await database.select().from(cards)).toEqual(before);
	});

	it("keeps the admin's title, area and image on re-import", async () => {
		const database = await createTestDatabase();
		await importBank(database, [bankCard('Q1')], fakeDependencies());
		await database
			.update(cards)
			.set({ title: 'Admin title', area: 'arts' })
			.where(eq(cards.wikidataItem, 'Q1'));
		const dependencies = fakeDependencies();

		const summary = await importBank(
			database,
			[{ ...bankCard('Q1'), commonsFile: 'Other.jpg' }],
			dependencies
		);

		expect(summary).toMatchObject({ inserted: 0, updated: 0, unchanged: 1 });
		expect(dependencies.fetchImage).not.toHaveBeenCalled();
		const [row] = await database
			.select()
			.from(cards)
			.where(eq(cards.wikidataItem, 'Q1'));
		expect(row).toMatchObject({ title: 'Admin title', area: 'arts' });
	});

	it('refreshes the Wikidata fields on re-import', async () => {
		const database = await createTestDatabase();
		await importBank(database, [bankCard('Q1')], fakeDependencies());
		const dependencies = fakeDependencies();
		dependencies.fetchEntries.mockImplementation(async (items: WikidataId[]) =>
			items.map(item => ({
				...catalogueEntry(item),
				sitelinks: 999,
				description: 'New description'
			}))
		);

		const summary = await importBank(database, [bankCard('Q1')], dependencies);

		expect(summary).toMatchObject({ updated: 1, unchanged: 0 });
		const [row] = await database
			.select()
			.from(cards)
			.where(eq(cards.wikidataItem, 'Q1'));
		expect(row).toMatchObject({
			sitelinks: 999,
			description: 'New description'
		});
	});

	it('refreshes the Wikipedia lead on re-import', async () => {
		const database = await createTestDatabase();
		await importBank(database, [bankCard('Q1')], fakeDependencies());
		const dependencies = fakeDependencies();
		dependencies.fetchLeads.mockResolvedValue(
			new Map([['Article_Q1', 'Rewritten lead']])
		);

		const summary = await importBank(database, [bankCard('Q1')], dependencies);

		expect(summary).toMatchObject({ updated: 1 });
		const [row] = await database.select().from(cards);
		expect(row?.summary).toBe('Rewritten lead');
	});

	it('keeps the stored lead when Wikipedia returns none', async () => {
		const database = await createTestDatabase();
		await importBank(database, [bankCard('Q1')], fakeDependencies());
		const dependencies = fakeDependencies();
		dependencies.fetchLeads.mockResolvedValue(new Map());

		const summary = await importBank(database, [bankCard('Q1')], dependencies);

		expect(summary).toMatchObject({ unchanged: 1 });
		const [row] = await database.select().from(cards);
		expect(row?.summary).toBe('Lead of Article_Q1');
	});

	it('keeps a card the admin retired', async () => {
		const database = await createTestDatabase();
		await importBank(database, [bankCard('Q1')], fakeDependencies());
		const retiredAt = new Date('2026-12-01T00:00:00Z');
		await database
			.update(cards)
			.set({ retiredAt })
			.where(eq(cards.wikidataItem, 'Q1'));

		await importBank(database, [bankCard('Q1')], fakeDependencies());

		const [row] = await database
			.select()
			.from(cards)
			.where(eq(cards.wikidataItem, 'Q1'));
		expect(row?.retiredAt).toEqual(retiredAt);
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

	it('never retires a card missing from the file', async () => {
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

		expect(summary).not.toHaveProperty('retired');
		const [row] = await database
			.select()
			.from(cards)
			.where(eq(cards.wikidataItem, 'Q2'));
		expect(row?.retiredAt).toBeNull();
	});
});
