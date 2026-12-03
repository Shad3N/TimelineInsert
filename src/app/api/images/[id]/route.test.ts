import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getCardImageUrl } from '@/card-bank/image-url';
import { images } from '@/database/schema';
import { type AppDatabase, createTestDatabase } from '@/database/test-database';

const state = vi.hoisted(() => ({ database: null as unknown }));

vi.mock('@/database/client', () => ({
	get database() {
		return state.database;
	}
}));

const { GET } = await import('./route');

const imageId = '7d4ab0b2-3c5e-4d6f-8a9b-0c1d2e3f4a5b';

function request(id: string) {
	return GET(new Request(`http://localhost/api/images/${id}`) as never, {
		params: Promise.resolve({ id })
	});
}

beforeEach(async () => {
	const database: AppDatabase = await createTestDatabase();
	await database.insert(images).values({
		id: imageId,
		data: Buffer.from([82, 73, 70, 70]),
		author: 'Author',
		license: 'CC BY-SA 4.0',
		sourceUrl: 'https://commons.wikimedia.org/wiki/File:A.jpg',
		commonsFile: 'A.jpg'
	});
	state.database = database;
});

describe('GET /api/images/[id]', () => {
	it('serves the WebP bytes with immutable caching', async () => {
		const response = await request(imageId);

		expect(response.status).toBe(200);
		expect(response.headers.get('Content-Type')).toBe('image/webp');
		expect(response.headers.get('Cache-Control')).toBe(
			'public, max-age=31536000, immutable'
		);
		expect([...new Uint8Array(await response.arrayBuffer())]).toEqual([
			82, 73, 70, 70
		]);
	});

	it('answers 404 for an unknown image', async () => {
		const response = await request('00000000-0000-4000-8000-000000000000');
		expect(response.status).toBe(404);
	});

	it('answers 404 for a malformed id', async () => {
		const response = await request('not-a-uuid');
		expect(response.status).toBe(404);
	});
});

describe('getCardImageUrl', () => {
	it('points at the image route', () => {
		expect(getCardImageUrl(imageId)).toBe(`/api/images/${imageId}`);
	});
});
