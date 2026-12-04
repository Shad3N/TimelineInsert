import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AdminDemoDisabledError } from '@/admin/access';
import { cards } from '@/database/schema';
import { type AppDatabase, createTestDatabase } from '@/database/test-database';

const state = vi.hoisted(() => ({ database: null as unknown }));

vi.mock('@/database/client', () => ({
	get database() {
		return state.database;
	}
}));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));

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
	vi.unstubAllEnvs();
});

describe('card actions with the demo turned off', () => {
	it('refuse and change nothing', async () => {
		vi.stubEnv('ADMIN_DEMO_ENABLED', '');
		await expect(
			updateCard(id, { title: 'X', area: 'arts', commonsFile: 'A.jpg' })
		).rejects.toThrow(AdminDemoDisabledError);
		await expect(retireCard(id)).rejects.toThrow(AdminDemoDisabledError);
		await expect(restoreCard(id)).rejects.toThrow(AdminDemoDisabledError);
		const [row] = await database.select().from(cards);
		expect(row).toMatchObject({ title: 'Title', retiredAt: null });
	});
});

describe('card actions with the demo turned on', () => {
	it('retire a card', async () => {
		vi.stubEnv('ADMIN_DEMO_ENABLED', 'true');
		expect(await retireCard(id)).toEqual({ ok: true, id });
		const [row] = await database.select().from(cards);
		expect(row?.retiredAt).toBeInstanceOf(Date);
	});
});
