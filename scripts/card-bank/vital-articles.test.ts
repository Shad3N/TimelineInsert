import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchVitalTitles, fetchWikidataIds } from './vital-articles';

afterEach(() => {
	vi.unstubAllGlobals();
});

function jsonResponse(body: unknown): Response {
	return new Response(JSON.stringify(body), {
		headers: { 'Content-Type': 'application/json' }
	});
}

describe('fetchWikidataIds', () => {
	it('asks for at most 50 titles per request', async () => {
		const fetchMock = vi.fn(async () => jsonResponse({ query: { pages: [] } }));
		vi.stubGlobal('fetch', fetchMock);
		const titles = Array.from({ length: 120 }, (_, index) => `Title ${index}`);

		await fetchWikidataIds(titles);

		expect(fetchMock).toHaveBeenCalledTimes(3);
	});

	it('maps a normalised and redirected title back to the title passed in', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () =>
				jsonResponse({
					query: {
						normalized: [{ from: 'napoleon', to: 'Napoleon' }],
						redirects: [{ from: 'Napoleon', to: 'Napoleon Bonaparte' }],
						pages: [
							{
								title: 'Napoleon Bonaparte',
								pageprops: { wikibase_item: 'Q517' }
							},
							{ title: 'Some list', pageprops: {} }
						]
					}
				})
			)
		);

		const ids = await fetchWikidataIds(['napoleon', 'Some list']);

		expect(ids.get('napoleon')).toEqual({
			item: 'Q517',
			wikipediaTitle: 'Napoleon_Bonaparte'
		});
		expect(ids.has('Some list')).toBe(false);
	});
});

describe('fetchVitalTitles', () => {
	it('keeps only existing article links, once each', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () =>
				jsonResponse({
					parse: {
						links: [
							{ ns: 0, title: 'Battle of Waterloo', exists: true },
							{ ns: 0, title: 'Battle of Waterloo', exists: true },
							{ ns: 4, title: 'Wikipedia:Vital articles', exists: true },
							{ ns: 0, title: 'Missing page', exists: false }
						]
					}
				})
			)
		);

		expect(await fetchVitalTitles('history')).toEqual(['Battle of Waterloo']);
	});
});
