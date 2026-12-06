import { describe, expect, it } from 'vitest';

import { buildItemsDateQuery } from '@/wikidata/items-date-query';

describe('buildItemsDateQuery', () => {
	const query = buildItemsDateQuery(['Q1', 'Q2'], ['birth', 'position-start']);

	it('limits the query to the given items', () => {
		expect(query).toContain('VALUES ?item { wd:Q1 wd:Q2 }');
	});

	it('matches each date source with its index', () => {
		expect(query).toContain('p:P569');
		expect(query).toContain('BIND(0 AS ?sourceIndex)');
		expect(query).toContain('p:P39');
		expect(query).toContain('BIND(1 AS ?sourceIndex)');
	});

	it('selects the sitelinks', () => {
		expect(query).toContain('wikibase:sitelinks ?sitelinks');
	});

	it('rejects an id that is not a Wikidata item', () => {
		expect(() => buildItemsDateQuery(['Q1 }'] as never, ['birth'])).toThrow();
	});
});
