import { z } from 'zod';

import type { Area } from '@/card-bank/areas';
import { mediawikiGet } from '@/card-bank/commons/mediawiki';
import type { WikidataId } from '@/types';

const vitalPagePrefix = 'Wikipedia:Vital articles/Level 4/';

/** Level-4 vital article pages that make up each area. */
export const vitalSectionPages: Record<Area, string[]> = {
	'history': ['History'],
	'people': ['People'],
	'arts': ['Arts'],
	'philosophy-religion': ['Philosophy and religion'],
	'society': ['Society and social sciences'],
	'science': [
		'Biology and health sciences',
		'Physical sciences',
		'Mathematics'
	],
	'technology': ['Technology'],
	'geography': ['Geography'],
	'everyday-life': ['Everyday life']
};

const parseResponseSchema = z.object({
	parse: z.object({
		links: z.array(
			z.object({
				ns: z.number(),
				title: z.string(),
				exists: z.boolean().optional()
			})
		)
	})
});

/** Titles of the existing articles listed on an area's vital article pages, each once. */
export async function fetchVitalTitles(area: Area): Promise<string[]> {
	const titles = new Set<string>();
	for (const page of vitalSectionPages[area]) {
		const response = parseResponseSchema.parse(
			await mediawikiGet('en.wikipedia.org', {
				action: 'parse',
				page: `${vitalPagePrefix}${page}`,
				prop: 'links'
			})
		);
		for (const link of response.parse.links) {
			if (link.ns === 0 && link.exists) {
				titles.add(link.title);
			}
		}
	}
	return [...titles];
}

const titleMappingSchema = z.array(
	z.object({ from: z.string(), to: z.string() })
);

const pagepropsResponseSchema = z.object({
	query: z
		.object({
			normalized: titleMappingSchema.optional(),
			redirects: titleMappingSchema.optional(),
			pages: z
				.array(
					z.object({
						title: z.string(),
						pageprops: z
							.object({ wikibase_item: z.string().optional() })
							.optional()
					})
				)
				.optional()
		})
		.optional()
});

const titlesPerRequest = 50;

/**
 * Looks up the Wikidata item of each Wikipedia article. Normalised and redirected titles
 * are followed, and the result is keyed by the title that was passed in.
 */
export async function fetchWikidataIds(
	titles: readonly string[]
): Promise<Map<string, { item: WikidataId; wikipediaTitle: string }>> {
	const result = new Map<
		string,
		{ item: WikidataId; wikipediaTitle: string }
	>();
	for (let start = 0; start < titles.length; start += titlesPerRequest) {
		const batch = titles.slice(start, start + titlesPerRequest);
		const { query } = pagepropsResponseSchema.parse(
			await mediawikiGet('en.wikipedia.org', {
				action: 'query',
				prop: 'pageprops',
				ppprop: 'wikibase_item',
				redirects: '1',
				titles: batch.join('|')
			})
		);
		const renamed = new Map(
			[...(query?.normalized ?? []), ...(query?.redirects ?? [])].map(
				({ from, to }) => [from, to]
			)
		);
		const items = new Map(
			(query?.pages ?? []).flatMap(page => {
				const item = page.pageprops?.wikibase_item;
				return item && /^Q\d+$/.test(item)
					? [[page.title, item as WikidataId] as const]
					: [];
			})
		);
		for (const title of batch) {
			let finalTitle = title;
			for (let hops = 0; renamed.has(finalTitle) && hops < 3; hops++) {
				finalTitle = renamed.get(finalTitle) ?? finalTitle;
			}
			const item = items.get(finalTitle);
			if (item) {
				result.set(title, {
					item,
					wikipediaTitle: finalTitle.replaceAll(' ', '_')
				});
			}
		}
	}
	return result;
}
