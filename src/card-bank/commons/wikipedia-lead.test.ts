import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchWikipediaLeads, leadsPerRequest } from './wikipedia-lead';

afterEach(() => {
	vi.unstubAllGlobals();
});

function stubExtracts(
	respond: (titles: string[]) => {
		normalized?: { from: string; to: string }[];
		redirects?: { from: string; to: string }[];
		pages: { title: string; extract?: string; missing?: boolean }[];
	}
) {
	const fetchMock = vi.fn(async (url: string) => {
		const titles = new URL(url).searchParams.get('titles')?.split('|') ?? [];
		return new Response(JSON.stringify({ query: respond(titles) }));
	});
	vi.stubGlobal('fetch', fetchMock);
	return fetchMock;
}

describe('fetchWikipediaLeads', () => {
	it('returns the first paragraph of each article, keyed by the stored title', async () => {
		stubExtracts(() => ({
			normalized: [{ from: 'Battle_of_Waterloo', to: 'Battle of Waterloo' }],
			pages: [
				{
					title: 'Battle of Waterloo',
					extract:
						'The Battle of Waterloo was fought on 18 June 1815.\nIt ended the Napoleonic Wars.'
				}
			]
		}));

		const leads = await fetchWikipediaLeads(['Battle_of_Waterloo']);

		expect(leads).toEqual(
			new Map([
				[
					'Battle_of_Waterloo',
					'The Battle of Waterloo was fought on 18 June 1815.'
				]
			])
		);
	});

	it('follows redirects back to the stored title', async () => {
		stubExtracts(() => ({
			normalized: [{ from: 'Old_name', to: 'Old name' }],
			redirects: [{ from: 'Old name', to: 'New name' }],
			pages: [{ title: 'New name', extract: 'Lead.' }]
		}));

		expect(await fetchWikipediaLeads(['Old_name'])).toEqual(
			new Map([['Old_name', 'Lead.']])
		);
	});

	it('leaves out missing articles and empty extracts', async () => {
		stubExtracts(() => ({
			pages: [
				{ title: 'Gone', missing: true },
				{ title: 'Empty', extract: '  \n ' }
			]
		}));

		expect(await fetchWikipediaLeads(['Gone', 'Empty'])).toEqual(new Map());
	});

	it('asks for the plain-text intro in batches', async () => {
		const fetchMock = stubExtracts(titles => ({
			pages: titles.map(title => ({ title, extract: `Lead of ${title}.` }))
		}));
		const titles = Array.from(
			{ length: leadsPerRequest + 1 },
			(_, index) => `T${index}`
		);

		const leads = await fetchWikipediaLeads(titles);

		expect(fetchMock).toHaveBeenCalledTimes(2);
		const params = new URL(fetchMock.mock.calls[0]![0]).searchParams;
		expect(params.get('prop')).toBe('extracts');
		expect(params.get('exintro')).toBe('1');
		expect(params.get('explaintext')).toBe('1');
		expect(params.get('redirects')).toBe('1');
		expect(leads.size).toBe(leadsPerRequest + 1);
		expect(leads.get('T3')).toBe('Lead of T3.');
	});
});
