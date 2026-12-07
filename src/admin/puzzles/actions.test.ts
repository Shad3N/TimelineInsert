import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { puzzles } from '@/database/schema';
import { type AppDatabase, createTestDatabase } from '@/database/test-database';

const state = vi.hoisted(() => ({ database: null as unknown }));
const requireAdminMock = vi.hoisted(() => vi.fn());
const operationMocks = vi.hoisted(() => ({
	generatePuzzleOperation: vi.fn(),
	redirect: vi.fn(),
	savePuzzleOperation: vi.fn()
}));

vi.mock('@/database/client', () => ({
	get database() {
		return state.database;
	}
}));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: operationMocks.redirect }));
vi.mock('@/auth/authorization', () => ({ requireAdmin: requireAdminMock }));
vi.mock('./operations', () => ({
	generatePuzzleOperation: operationMocks.generatePuzzleOperation,
	PuzzleValidationError: class PuzzleValidationError extends Error {},
	savePuzzleOperation: operationMocks.savePuzzleOperation
}));

const { generatePuzzleAction, savePuzzleAction } =
	await import('@/admin/puzzles/actions');

let database: AppDatabase;

beforeEach(async () => {
	database = await createTestDatabase();
	state.database = database;
});

afterEach(() => {
	requireAdminMock.mockReset();
});

describe('puzzle actions without an admin', () => {
	it('refuse generation and manual saves without writing puzzles', async () => {
		requireAdminMock.mockRejectedValue(new Error('Access denied.'));
		const generateData = new FormData();
		generateData.set('kind', 'daily');
		generateData.set('date', '2026-01-02');
		const saveData = new FormData();
		saveData.set('kind', 'daily');
		saveData.set('date', '2026-01-02');
		saveData.set('area', 'history');
		saveData.set('era', 'medieval');

		await expect(generatePuzzleAction({}, generateData)).rejects.toThrow(
			'Access denied.'
		);
		await expect(savePuzzleAction({}, saveData)).rejects.toThrow(
			'Access denied.'
		);
		expect(await database.select().from(puzzles)).toEqual([]);
	});
});

describe('generatePuzzleAction', () => {
	it('redirects to the generated puzzle when requested by the form', async () => {
		const puzzleId = '00000000-0000-4000-8000-000000000001';
		operationMocks.generatePuzzleOperation.mockResolvedValue({
			puzzleId,
			themeLabel: 'History · Medieval'
		});
		operationMocks.redirect.mockImplementation((destination: string) => {
			throw new Error(`Redirected to ${destination}`);
		});
		const formData = new FormData();
		formData.set('kind', 'daily');
		formData.set('date', '2026-01-02');
		formData.set('openGeneratedPuzzle', 'true');

		await expect(generatePuzzleAction({}, formData)).rejects.toThrow(
			`Redirected to /admin/puzzles/${puzzleId}`
		);
	});
});
