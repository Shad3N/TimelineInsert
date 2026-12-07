import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { puzzles } from '@/database/schema';
import { type AppDatabase, createTestDatabase } from '@/database/test-database';

const state = vi.hoisted(() => ({ database: null as unknown }));
const requireAdminMock = vi.hoisted(() => vi.fn());
const PuzzleValidationErrorMock = vi.hoisted(() => class extends Error {});
const operationMocks = vi.hoisted(() => ({
	createEmptyPuzzleDraftOperation: vi.fn(),
	generatePuzzleOperation: vi.fn(),
	publishPuzzleOperation: vi.fn(),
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
	createEmptyPuzzleDraftOperation:
		operationMocks.createEmptyPuzzleDraftOperation,
	generatePuzzleOperation: operationMocks.generatePuzzleOperation,
	PuzzleValidationError: PuzzleValidationErrorMock,
	publishPuzzleOperation: operationMocks.publishPuzzleOperation,
	savePuzzleOperation: operationMocks.savePuzzleOperation
}));

const {
	createEmptyPuzzleDraftAction,
	generatePuzzleAction,
	publishPuzzleAction,
	savePuzzleAction
} = await import('@/admin/puzzles/actions');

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
		const createDraftData = new FormData();
		createDraftData.set('kind', 'daily');
		createDraftData.set('date', '2026-01-02');
		const saveData = new FormData();
		saveData.set('kind', 'daily');
		saveData.set('date', '2026-01-02');
		saveData.set('area', 'history');
		saveData.set('era', 'medieval');
		const publishData = new FormData();
		publishData.set('puzzleId', '00000000-0000-4000-8000-000000000001');

		await expect(generatePuzzleAction({}, generateData)).rejects.toThrow(
			'Access denied.'
		);
		await expect(
			createEmptyPuzzleDraftAction({}, createDraftData)
		).rejects.toThrow('Access denied.');
		await expect(savePuzzleAction({}, saveData)).rejects.toThrow(
			'Access denied.'
		);
		await expect(publishPuzzleAction({}, publishData)).rejects.toThrow(
			'Access denied.'
		);
		expect(await database.select().from(puzzles)).toEqual([]);
	});
});

describe('createEmptyPuzzleDraftAction', () => {
	it('redirects to the newly created empty draft', async () => {
		const puzzleId = '00000000-0000-4000-8000-000000000001';
		operationMocks.createEmptyPuzzleDraftOperation.mockResolvedValue({
			puzzleId
		});
		operationMocks.redirect.mockImplementation((destination: string) => {
			throw new Error(`Redirected to ${destination}`);
		});
		const formData = new FormData();
		formData.set('kind', 'daily');
		formData.set('date', '2026-01-02');

		await expect(createEmptyPuzzleDraftAction({}, formData)).rejects.toThrow(
			`Redirected to /admin/puzzles/${puzzleId}`
		);
		expect(operationMocks.createEmptyPuzzleDraftOperation).toHaveBeenCalledWith(
			database,
			'daily',
			'2026-01-02'
		);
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

describe('savePuzzleAction', () => {
	it('saves the submitted puzzle as published when Publish is selected', async () => {
		const puzzleId = '00000000-0000-4000-8000-000000000001';
		operationMocks.savePuzzleOperation.mockResolvedValue({
			puzzleId
		});
		operationMocks.redirect.mockImplementation((destination: string) => {
			throw new Error(`Redirected to ${destination}`);
		});
		const formData = new FormData();
		formData.set('intent', 'publish');
		formData.set('puzzleId', puzzleId);
		formData.set('kind', 'daily');
		formData.set('date', '2026-01-02');
		formData.set('area', 'history');
		formData.set('era', 'medieval');
		formData.append('cardId', '00000000-0000-4000-8000-000000000002');
		formData.append('cardId', '00000000-0000-4000-8000-000000000003');

		await expect(savePuzzleAction({}, formData)).rejects.toThrow(
			'Redirected to /admin/puzzles'
		);
		expect(operationMocks.savePuzzleOperation).toHaveBeenCalledWith(
			database,
			expect.objectContaining({ kind: 'daily', date: '2026-01-02' }),
			{ status: 'published' }
		);
	});
});

describe('publishPuzzleAction', () => {
	it('publishes the selected draft and returns to the schedule', async () => {
		const puzzleId = '00000000-0000-4000-8000-000000000001';
		operationMocks.publishPuzzleOperation.mockResolvedValue(undefined);
		operationMocks.redirect.mockImplementation((destination: string) => {
			throw new Error(`Redirected to ${destination}`);
		});
		const formData = new FormData();
		formData.set('puzzleId', puzzleId);

		await expect(publishPuzzleAction({}, formData)).rejects.toThrow(
			'Redirected to /admin/puzzles'
		);
		expect(operationMocks.publishPuzzleOperation).toHaveBeenCalledWith(
			database,
			puzzleId
		);
	});

	it('returns validation errors to the schedule form', async () => {
		operationMocks.publishPuzzleOperation.mockRejectedValue(
			new PuzzleValidationErrorMock('This puzzle is already published.')
		);
		const formData = new FormData();
		formData.set('puzzleId', '00000000-0000-4000-8000-000000000001');

		await expect(publishPuzzleAction({}, formData)).resolves.toEqual({
			error: 'This puzzle is already published.'
		});
	});
});
