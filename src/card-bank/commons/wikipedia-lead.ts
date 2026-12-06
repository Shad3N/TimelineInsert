import { z } from 'zod';

import { mediawikiGet } from './mediawiki';

/** The TextExtracts API returns intros for at most 20 pages per request. */
export const leadsPerRequest = 20;

const titleMappingSchema = z.array(
	z.object({ from: z.string(), to: z.string() })
);

const extractsResponseSchema = z.object({
	query: z
		.object({
			normalized: titleMappingSchema.optional(),
			redirects: titleMappingSchema.optional(),
			pages: z.array(
				z.object({ title: z.string(), extract: z.string().optional() })
			)
		})
		.optional()
});

/** The first non-empty paragraph of a plain-text intro. */
function firstParagraph(extract: string): string | undefined {
	return extract
		.split('\n')
		.map(paragraph => paragraph.trim())
		.find(paragraph => paragraph !== '');
}

/**
 * The opening paragraph of each English Wikipedia article, keyed by the title as given
 * (underscores and redirects are followed). Articles without an intro are left out.
 */
export async function fetchWikipediaLeads(
	titles: readonly string[]
): Promise<Map<string, string>> {
	const leads = new Map<string, string>();
	for (let start = 0; start < titles.length; start += leadsPerRequest) {
		const batch = titles.slice(start, start + leadsPerRequest);
		const { query } = extractsResponseSchema.parse(
			await mediawikiGet('en.wikipedia.org', {
				action: 'query',
				prop: 'extracts',
				exintro: '1',
				explaintext: '1',
				exlimit: String(leadsPerRequest),
				redirects: '1',
				titles: batch.join('|')
			})
		);
		if (!query) {
			continue;
		}
		const normalized = new Map(query.normalized?.map(m => [m.from, m.to]));
		const redirected = new Map(query.redirects?.map(m => [m.from, m.to]));
		const leadByPage = new Map(
			query.pages.flatMap(page => {
				const lead = page.extract && firstParagraph(page.extract);
				return lead ? [[page.title, lead] as const] : [];
			})
		);
		for (const title of batch) {
			const name = normalized.get(title) ?? title;
			const lead = leadByPage.get(redirected.get(name) ?? name);
			if (lead) {
				leads.set(title, lead);
			}
		}
	}
	return leads;
}
