import 'server-only';
import { cacheLife } from 'next/cache';

import type { CatalogueEntry } from '@/wikidata/catalogue-types';
import type { DateSourceName } from '@/wikidata/date-sources';
import { parseCatalogueRows } from '@/wikidata/parse-catalogue';
import { runSparqlQuery } from '@/wikidata/query-service';

/**
 * Runs a catalogue query on Wikidata and turns its rows into dated facts, as
 * `parseCatalogueRows` describes; results are cached per query.
 *
 * @param sparql Query text whose `?sourceIndex` in each row indexes `dateSourceNames`.
 * @param dateSourceNames Date sources the query matches, in the order of its `?sourceIndex` values.
 * @returns One entry per fact.
 */
export async function runCatalogueQuery(
	sparql: string,
	dateSourceNames: readonly DateSourceName[]
): Promise<CatalogueEntry[]> {
	'use cache';
	cacheLife('max');

	return parseCatalogueRows(await runSparqlQuery(sparql), dateSourceNames);
}
