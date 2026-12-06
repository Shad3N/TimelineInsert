import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { cards } from '@/database/schema';
import { type AppDatabase, createTestDatabase } from '@/database/test-database';

const state = vi.hoisted(() => ({ database: null as unknown }));
const requireAdminMock = vi.hoisted(() => vi.fn());

vi.mock('@/database/client', () => ({
	get database() {
		return state.database;
	}
}));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/auth/authorization', () => ({ requireAdmin: requireAdminMock }));

const { restoreCard, retireCard, updateCard } =
	await import('@/admin/cards/actions');

const id = '7d4ab0b2-3c5e-4d6f-8a9b-0c1d2e3f4a5b';
let database: AppDatabase;

beforeEach(async () => {
	database = await createTestDatabase();
	await database.insert(cards).values({
		id,
		title: 'Title',
		year: 1,
		precision: 'year',
		area: 'history',
		wikidataItem: 'Q1',
		dateSource: { type: 'item', property: 'P585' }
	});
	state.database = database;
});

afterEach(() => {
	requireAdminMock.mockReset();
});

describe('card actions without an admin', () => {
	it('refuse and change nothing', async () => {
		requireAdminMock.mockRejectedValue(new Error('Access denied.'));
		await expect(
			updateCard(id, { title: 'X', area: 'arts', commonsFile: 'A.jpg' })
		).rejects.toThrow('Access denied.');
		await expect(retireCard(id)).rejects.toThrow('Access denied.');
		await expect(restoreCard(id)).rejects.toThrow('Access denied.');
		const [row] = await database.select().from(cards);
		expect(row).toMatchObject({ title: 'Title', retiredAt: null });
	});
});

describe('card actions with an admin', () => {
	it('retire a card', async () => {
		requireAdminMock.mockResolvedValue({
			id: 'admin',
			name: 'Admin',
			role: 'admin'
		});
		expect(await retireCard(id)).toEqual({ ok: true, id });
		const [row] = await database.select().from(cards);
		expect(row?.retiredAt).toBeInstanceOf(Date);
	});
});
