import { describe, expect, it } from 'vitest';

import type { TimelineDate } from '@/types';

import { dateComparisonModeForCards, findCorrectGapRange } from './rules';

function day(year: number, month: number, date: number): TimelineDate {
	return { year, month, day: date, precision: 'day', approximate: false };
}

describe('date comparison mode', () => {
	it('uses the coarsest precision present in the puzzle', () => {
		expect(
			dateComparisonModeForCards([{ precision: 'day' }, { precision: 'month' }])
		).toBe('full-date');
		expect(
			dateComparisonModeForCards([{ precision: 'day' }, { precision: 'year' }])
		).toBe('year');
		expect(dateComparisonModeForCards([{ precision: 'century' }])).toBe('year');
	});

	it('accepts any order within the same year when a puzzle compares by year', () => {
		const timeline = [
			{ date: day(2000, 1, 1) },
			{ date: day(2000, 12, 31) },
			{ date: day(2001, 1, 1) }
		];
		const insertedDate = day(2000, 6, 1);

		expect(findCorrectGapRange(timeline, insertedDate, 'full-date')).toEqual({
			first: 1,
			last: 1
		});
		expect(findCorrectGapRange(timeline, insertedDate, 'year')).toEqual({
			first: 0,
			last: 2
		});
	});
});
