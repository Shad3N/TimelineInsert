import { describe, expect, it } from 'vitest';

import {
	cardFiltersToSearch,
	normalizeSearch,
	defaultCardFilters,
	parseCardFilters
} from '@/admin/cards/filters';

describe('parseCardFilters', () => {
	it('gives the defaults for no parameters', () => {
		expect(parseCardFilters({})).toEqual({
			q: '',
			area: null,
			era: null,
			status: 'active',
			sort: 'sitelinks',
			page: 1
		});
		expect(defaultCardFilters).toEqual(parseCardFilters({}));
	});

	it('falls back to the defaults for invalid values', () => {
		expect(
			parseCardFilters({
				page: '-3',
				area: 'cooking',
				era: 'future',
				status: 'gone',
				sort: 'x'
			})
		).toEqual(defaultCardFilters);
		expect(parseCardFilters({ page: 'abc' }).page).toBe(1);
		expect(parseCardFilters({ page: '2.5' }).page).toBe(1);
	});

	it('takes the first value of a repeated parameter', () => {
		expect(parseCardFilters({ page: ['2', '5'] }).page).toBe(2);
	});

	it('reads valid values', () => {
		expect(
			parseCardFilters({
				q: '  Waterloo ',
				area: 'history',
				era: 'modern',
				status: 'retired',
				sort: 'date',
				page: '3'
			})
		).toEqual({
			q: 'Waterloo',
			area: 'history',
			era: 'modern',
			status: 'retired',
			sort: 'date',
			page: 3
		});
	});

	it('cuts the search text to 100 characters', () => {
		expect(parseCardFilters({ q: 'x'.repeat(150) }).q).toHaveLength(100);
	});
});

describe('cardFiltersToSearch', () => {
	it('leaves out default values', () => {
		expect(cardFiltersToSearch({ area: 'arts', page: 1 })).toBe('?area=arts');
		expect(cardFiltersToSearch({})).toBe('');
	});

	it('keeps every non-default value', () => {
		expect(
			cardFiltersToSearch({ q: 'a b', status: 'all', sort: 'title', page: 2 })
		).toBe('?q=a+b&status=all&sort=title&page=2');
	});
});

describe('normalizeSearch', () => {
	it('trims and cuts the text the way the server reads it', () => {
		expect(normalizeSearch('  rome ')).toBe('rome');
		const long = 'x'.repeat(150);
		expect(normalizeSearch(long)).toBe(parseCardFilters({ q: long }).q);
	});
});
