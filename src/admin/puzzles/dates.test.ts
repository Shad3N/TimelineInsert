import { describe, expect, it } from 'vitest';

import { canEditPuzzle, type PuzzleStatus } from './dates';

const now = new Date('2026-01-01T12:00:00.000Z');
const cases: {
	status: PuzzleStatus | null;
	opensAt: Date;
	closesAt: Date;
	expected: boolean;
}[] = [
	{
		status: null,
		opensAt: new Date('2026-01-01T00:00:00.000Z'),
		closesAt: new Date('2026-01-02T00:00:00.000Z'),
		expected: true
	},
	{
		status: 'draft',
		opensAt: new Date('2026-01-01T00:00:00.000Z'),
		closesAt: new Date('2026-01-02T00:00:00.000Z'),
		expected: true
	},
	{
		status: 'scheduled',
		opensAt: new Date('2026-01-01T00:00:00.000Z'),
		closesAt: new Date('2026-01-02T00:00:00.000Z'),
		expected: false
	},
	{
		status: 'published',
		opensAt: new Date('2026-01-02T00:00:00.000Z'),
		closesAt: new Date('2026-01-03T00:00:00.000Z'),
		expected: true
	}
];

describe('canEditPuzzle', () => {
	it.each(cases)('returns $expected for $status windows', puzzle => {
		expect(canEditPuzzle(puzzle, now)).toBe(puzzle.expected);
	});
});
