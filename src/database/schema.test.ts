import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { cards, images } from '@/database/schema';
import { createTestDatabase } from '@/database/test-database';

const image = {
	id: '00000000-0000-4000-8000-000000000001',
	data: Buffer.from([1, 2, 3]),
	author: 'Jacques-Louis David',
	license: 'Public domain',
	sourceUrl: 'https://commons.wikimedia.org/wiki/File:Napoleon.jpg',
	commonsFile: 'Napoleon.jpg'
} as const;

const card = {
	id: '00000000-0000-4000-8000-000000000002',
	title: 'Battle of Waterloo',
	description: '1815 battle',
	year: 1815,
	month: 6,
	day: 18,
	precision: 'day',
	approximate: false,
	area: 'history',
	sitelinks: 180,
	wikidataItem: 'Q48314',
	dateSource: { type: 'item', property: 'P585' },
	wikipediaTitle: 'Battle_of_Waterloo',
	imageId: image.id
} as const;

describe('cards schema', () => {
	it('stores a card with its image and reads typed values back', async () => {
		const database = await createTestDatabase();
		await database.insert(images).values(image);
		await database.insert(cards).values(card);

		const [row] = await database
			.select()
			.from(cards)
			.innerJoin(images, eq(cards.imageId, images.id));

		expect(row?.cards.dateSource).toEqual({ type: 'item', property: 'P585' });
		expect(row?.cards.approximate).toBe(false);
		expect(row?.cards.retiredAt).toBeNull();
		expect(row?.images.author).toBe('Jacques-Louis David');
	});

	it('rejects a second card for the same item and date source', async () => {
		const database = await createTestDatabase();
		await database.insert(images).values(image);
		await database.insert(cards).values(card);

		await expect(
			database
				.insert(cards)
				.values({ ...card, id: '00000000-0000-4000-8000-000000000003' })
		).rejects.toThrow();
	});

	it('requires every card to come from a Wikidata fact', async () => {
		const database = await createTestDatabase();
		await database.insert(images).values(image);

		await expect(
			database.insert(cards).values({
				...card,
				wikidataItem: null as never,
				dateSource: null as never
			})
		).rejects.toThrow();
	});
});
