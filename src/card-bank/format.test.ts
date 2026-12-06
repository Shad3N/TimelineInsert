import { describe, expect, it } from 'vitest';

import { eraOf, eraYearRange, formatCardDate } from '@/card-bank/format';
import type { TimelineDate } from '@/types';

function date(partial: Partial<TimelineDate> & { year: number }): TimelineDate {
	return { precision: 'year', approximate: false, ...partial };
}

describe('eraOf', () => {
	it('splits the timeline at 500, 1500, 1800 and 1946', () => {
		expect(eraOf(-3000)).toBe('ancient');
		expect(eraOf(499)).toBe('ancient');
		expect(eraOf(500)).toBe('medieval');
		expect(eraOf(1499)).toBe('medieval');
		expect(eraOf(1500)).toBe('early-modern');
		expect(eraOf(1800)).toBe('modern');
		expect(eraOf(1945)).toBe('modern');
		expect(eraOf(1946)).toBe('contemporary');
	});
});

describe('eraYearRange', () => {
	it('gives an inclusive start and an exclusive end', () => {
		expect(eraYearRange('ancient')).toEqual({ from: null, to: 500 });
		expect(eraYearRange('modern')).toEqual({ from: 1800, to: 1946 });
		expect(eraYearRange('contemporary')).toEqual({ from: 1946, to: null });
	});
});

describe('formatCardDate', () => {
	it.each([
		[date({ year: -490 }), '490 BCE'],
		[
			date({ year: 1452, month: 4, day: 15, precision: 'day' }),
			'15 April 1452'
		],
		[date({ year: 1969, month: 7, precision: 'month' }), 'July 1969'],
		[date({ year: -2560, approximate: true }), 'c. 2560 BCE'],
		[date({ year: 1500, precision: 'century' }), '16th century'],
		[date({ year: -401, precision: 'century' }), '5th century BCE'],
		[date({ year: 1901, precision: 'century' }), '20th century'],
		[date({ year: 1111, precision: 'century' }), '12th century'],
		[date({ year: 1450, precision: 'decade' }), '1450s'],
		[date({ year: -4000, precision: 'millennium' }), '4th millennium BCE'],
		[
			date({ year: -1_900_000, precision: 'hundred-thousand-years' }),
			'1.9 million years ago'
		],
		[
			date({ year: -13_787_000_000, precision: 'hundred-million-years' }),
			'13.8 billion years ago'
		],
		[
			date({ year: -4_540_000_000, precision: 'billion-years' }),
			'4.5 billion years ago'
		],
		[
			date({ year: -35_000, precision: 'ten-thousand-years' }),
			'37,000 years ago'
		]
	])('formats %j as %s', (input, expected) => {
		expect(formatCardDate(input)).toBe(expected);
	});
});
