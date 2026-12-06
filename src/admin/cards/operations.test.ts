import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
	setRetiredOperation,
	updateCardOperation
} from '@/admin/cards/operations';
import { cardIdFor } from '@/card-bank/card-id';
import type { StoredImage } from '@/card-bank/commons/store-image';
import { cards, images } from '@/database/schema';
import { type AppDatabase, createTestDatabase } from '@/database/test-database';

const imageA = '00000000-0000-4000-8000-00000000000a';
const imageB = '00000000-0000-4000-8000-00000000000b';
const id = cardIdFor('Q1', { type: 'item', property: 'P585' });
const unknownId = '00000000-0000-4000-8000-000000000000';

let database: AppDatabase;

beforeEach(async () => {
	database = await createTestDatabase();
	await database.insert(images).values(
		[imageA, imageB].map((imageId, index) => ({
			id: imageId,
			data: Buffer.from([index]),
			author: 'Author',
			license: 'Public domain',
			sourceUrl: `https://commons.example/${index}.jpg`,
			commonsFile: index === 0 ? 'A.jpg' : 'B.jpg'
		}))
	);
	await database.insert(cards).values({
		id,
		title: 'Old title',
		year: 1815,
		precision: 'year',
		area: 'history',
		wikidataItem: 'Q1',
		dateSource: { type: 'item', property: 'P585' },
		imageId: imageA
	});
});

async function stored() {
	const [row] = await database.select().from(cards).where(eq(cards.id, id));
	return row;
}

const keepImage = vi.fn(async (): Promise<StoredImage> => ({
	imageId: imageA
}));

describe('updateCardOperation', () => {
	it('saves a trimmed title and the area', async () => {
		const result = await updateCardOperation(
			database,
			id,
			{ title: '  New  ', area: 'arts', commonsFile: 'A.jpg' },
			keepImage
		);
		expect(result).toEqual({ ok: true, id });
		expect(await stored()).toMatchObject({ title: 'New', area: 'arts' });
	});

	it('refuses an empty title with a field error', async () => {
		const result = await updateCardOperation(
			database,
			id,
			{ title: '   ', area: 'arts', commonsFile: 'A.jpg' },
			keepImage
		);
		expect(result.ok).toBe(false);
		expect(result.ok === false && result.fieldErrors?.title).toBeTruthy();
		expect((await stored())?.title).toBe('Old title');
	});

	it('refuses a file name that is only the File: prefix', async () => {
		const result = await updateCardOperation(
			database,
			id,
			{ title: 'New', area: 'history', commonsFile: 'File:' },
			keepImage
		);
		expect(result.ok === false && result.fieldErrors?.commonsFile).toBe(
			'Enter a Wikimedia Commons file name'
		);
	});

	it('refuses characters a Commons file name cannot have', async () => {
		const result = await updateCardOperation(
			database,
			id,
			{ title: 'New', area: 'history', commonsFile: 'A.jpg|File:B.jpg' },
			keepImage
		);
		expect(result.ok === false && result.fieldErrors?.commonsFile).toBeTruthy();
	});

	it('strips the File: prefix and spaces around the name', async () => {
		const storeImage = vi.fn(async (): Promise<StoredImage> => ({
			imageId: imageB
		}));
		await updateCardOperation(
			database,
			id,
			{ title: 'Old title', area: 'history', commonsFile: 'File:  B.jpg ' },
			storeImage
		);
		expect(storeImage).toHaveBeenCalledWith(database, 'B.jpg');
	});

	it('refuses an unknown area', async () => {
		const result = await updateCardOperation(
			database,
			id,
			{ title: 'New', area: 'cooking', commonsFile: 'A.jpg' },
			keepImage
		);
		expect(result.ok === false && result.fieldErrors?.area).toBeTruthy();
	});

	it('reports an unknown card', async () => {
		expect(
			await updateCardOperation(
				database,
				unknownId,
				{ title: 'New', area: 'arts', commonsFile: 'A.jpg' },
				keepImage
			)
		).toEqual({ ok: false, message: 'Card not found' });
	});

	it('switches to another stored image', async () => {
		const storeImage = vi.fn(async (): Promise<StoredImage> => ({
			imageId: imageB
		}));
		await updateCardOperation(
			database,
			id,
			{ title: 'Old title', area: 'history', commonsFile: 'B.jpg' },
			storeImage
		);
		expect(storeImage).toHaveBeenCalledWith(database, 'B.jpg');
		expect((await stored())?.imageId).toBe(imageB);
	});

	it('does not touch the image when the file is unchanged', async () => {
		const storeImage = vi.fn();
		await updateCardOperation(
			database,
			id,
			{ title: 'New', area: 'history', commonsFile: 'A.jpg' },
			storeImage
		);
		expect(storeImage).not.toHaveBeenCalled();
	});

	it('keeps the old image when the new file is not free', async () => {
		const result = await updateCardOperation(
			database,
			id,
			{ title: 'New', area: 'history', commonsFile: 'Bad.jpg' },
			async () => ({ error: 'not-free' })
		);
		expect(result.ok === false && result.fieldErrors?.commonsFile).toBe(
			'This file is not freely licensed or does not exist on Wikimedia Commons'
		);
		expect(await stored()).toMatchObject({
			title: 'Old title',
			imageId: imageA
		});
	});

	it('tells how long to wait when Wikimedia throttles the download', async () => {
		const result = await updateCardOperation(
			database,
			id,
			{ title: 'New', area: 'history', commonsFile: 'B2.jpg' },
			async () => ({ error: 'throttled', retryAfterSeconds: 600 })
		);
		expect(result.ok === false && result.fieldErrors?.commonsFile).toBe(
			'Wikimedia is busy right now, try again in 10 minutes'
		);
		expect((await stored())?.imageId).toBe(imageA);
	});

	it('saves an edit of a retired card and keeps it retired', async () => {
		const retiredAt = new Date('2026-12-01T00:00:00Z');
		await database.update(cards).set({ retiredAt }).where(eq(cards.id, id));
		await updateCardOperation(
			database,
			id,
			{ title: 'Edited', area: 'history', commonsFile: 'A.jpg' },
			keepImage
		);
		expect(await stored()).toMatchObject({ title: 'Edited', retiredAt });
	});
});

describe('setRetiredOperation', () => {
	it('retires and restores a card', async () => {
		expect(await setRetiredOperation(database, id, true)).toEqual({
			ok: true,
			id
		});
		expect((await stored())?.retiredAt).toBeInstanceOf(Date);
		await setRetiredOperation(database, id, false);
		expect((await stored())?.retiredAt).toBeNull();
	});

	it('reports an unknown card', async () => {
		expect(await setRetiredOperation(database, unknownId, true)).toEqual({
			ok: false,
			message: 'Card not found'
		});
	});
});
