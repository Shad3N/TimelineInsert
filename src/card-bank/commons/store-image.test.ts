import { afterEach, describe, expect, it, vi } from 'vitest';

import { ThrottledError } from '@/card-bank/commons/fetch-with-retry';
import {
	downloadCardImage,
	storeCardImage
} from '@/card-bank/commons/store-image';
import { images } from '@/database/schema';
import { createTestDatabase } from '@/database/test-database';

const credit = {
	thumbUrl: 'https://upload.example/A.jpg',
	author: 'Author',
	license: 'CC BY-SA 4.0',
	sourceUrl: 'https://commons.example/A.jpg'
};

describe('storeCardImage', () => {
	it('reuses a stored image with the same Commons file', async () => {
		const database = await createTestDatabase();
		await database.insert(images).values({
			id: '00000000-0000-4000-8000-000000000001',
			data: Buffer.from([1]),
			...credit,
			commonsFile: 'A.jpg'
		});
		const download = vi.fn();

		const result = await storeCardImage(database, 'A.jpg', download);

		expect(result).toEqual({ imageId: '00000000-0000-4000-8000-000000000001' });
		expect(download).not.toHaveBeenCalled();
	});

	it('downloads and stores a new file', async () => {
		const database = await createTestDatabase();
		const download = vi.fn(async () => ({
			image: credit,
			webp: Buffer.from([7])
		}));

		const result = await storeCardImage(database, 'B.jpg', download);

		expect(result).toHaveProperty('imageId');
		const rows = await database.select().from(images);
		expect(rows).toHaveLength(1);
		expect(rows[0]).toMatchObject({ commonsFile: 'B.jpg', author: 'Author' });
	});

	it('reports a file that is not freely licensed', async () => {
		const database = await createTestDatabase();
		const result = await storeCardImage(database, 'C.jpg', async () => null);
		expect(result).toEqual({ error: 'not-free' });
		expect(await database.select().from(images)).toHaveLength(0);
	});

	it('reports a failed download', async () => {
		const database = await createTestDatabase();
		const result = await storeCardImage(database, 'D.jpg', async () => {
			throw new Error('ECONNRESET');
		});
		expect(result).toEqual({ error: 'download-failed' });
	});

	it('reports throttling with the delay Wikimedia asks for', async () => {
		const database = await createTestDatabase();
		const result = await storeCardImage(database, 'E.jpg', async () => {
			throw new ThrottledError('https://commons.example/', 429, 600);
		});
		expect(result).toEqual({ error: 'throttled', retryAfterSeconds: 600 });
	});
});

describe('downloadCardImage', () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('gives up at once when asked for a single attempt', async () => {
		const fetchMock = vi.fn(async (url: string) =>
			url.includes('commons.wikimedia.org')
				? new Response(
						JSON.stringify({
							query: {
								pages: [
									{
										imageinfo: [
											{
												thumburl: 'https://upload.example/A.jpg',
												descriptionurl: 'https://commons.example/A.jpg',
												extmetadata: {
													LicenseShortName: { value: 'Public domain' }
												}
											}
										]
									}
								]
							}
						})
					)
				: new Response('', { status: 404 })
		);
		vi.stubGlobal('fetch', fetchMock);

		await expect(
			downloadCardImage('A.jpg', { retry: { attempts: 1 } })
		).rejects.toThrow(/404/);
		expect(fetchMock).toHaveBeenCalledTimes(2);
	});

	it('does not wait out throttling during a request', async () => {
		const fetchMock = vi.fn(
			async () =>
				new Response('', { status: 429, headers: { 'Retry-After': '5' } })
		);
		vi.stubGlobal('fetch', fetchMock);

		await expect(downloadCardImage('A.jpg')).rejects.toBeInstanceOf(
			ThrottledError
		);
		expect(fetchMock).toHaveBeenCalledTimes(1);
	});
});
