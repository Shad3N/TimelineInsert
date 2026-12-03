import { writeFile } from 'node:fs/promises';
import { setTimeout as sleep } from 'node:timers/promises';

import { z } from 'zod';

import { type Area, areas } from '@/card-bank/areas';
import {
	bankCardSchema,
	readBankFile,
	rejectedSchema,
	writeBankFile
} from '@/card-bank/bank-file';
import { buildCandidates, fetchDateSourceNames } from '@/card-bank/pick-date';
import type { WikidataId } from '@/types';
import type { CatalogueEntry } from '@/wikidata/catalogue-types';
import { buildItemsDateQuery } from '@/wikidata/items-date-query';
import { parseCatalogueRows } from '@/wikidata/parse-catalogue';
import { runSparqlQuery } from '@/wikidata/query-service';

import { fetchVitalTitles, fetchWikidataIds } from './vital-articles';

const itemsPerQuery = 100;

const queryAttempts = 4;

/** Runs a query, retrying after a pause when the connection drops or the service times out. */
async function runQueryWithRetry(query: string) {
	for (let attempt = 1; ; attempt++) {
		try {
			return await runSparqlQuery(query);
		} catch (error) {
			if (attempt >= queryAttempts) {
				throw error;
			}
			console.warn(`
query failed (${String(error)}), retrying`);
			await sleep(attempt * 15_000);
		}
	}
}

async function fetchEntries(
	items: readonly WikidataId[]
): Promise<CatalogueEntry[]> {
	const entries: CatalogueEntry[] = [];
	for (let start = 0; start < items.length; start += itemsPerQuery) {
		const batch = items.slice(start, start + itemsPerQuery);
		const rows = await runQueryWithRetry(
			buildItemsDateQuery(batch, fetchDateSourceNames)
		);
		entries.push(...parseCatalogueRows(rows, fetchDateSourceNames));
		process.stdout.write('.');
	}
	process.stdout.write('\n');
	return entries;
}

async function main() {
	const rejected = await readBankFile('data/rejected.json', rejectedSchema);
	const approved = await readBankFile(
		'data/cards.json',
		z.array(bankCardSchema)
	);

	const items = new Map<WikidataId, { area: Area; wikipediaTitle: string }>();
	for (const area of areas) {
		const titles = await fetchVitalTitles(area);
		const ids = await fetchWikidataIds(titles);
		for (const { item, wikipediaTitle } of ids.values()) {
			if (!items.has(item)) {
				items.set(item, { area, wikipediaTitle });
			}
		}
		console.log(`${area}: ${titles.length} articles, ${ids.size} with an item`);
	}

	const entries = await fetchEntries([...items.keys()]);
	const { candidates, undated } = buildCandidates({
		items,
		entries,
		rejected,
		approved
	});

	await writeBankFile('data/candidates.json', candidates);
	await writeFile(
		'data/undated.md',
		[
			'# Vital articles without a usable Wikidata date',
			'',
			'Candidates for cards an admin creates by hand.',
			'',
			...undated.map(item => {
				const title = items.get(item)?.wikipediaTitle ?? item;
				return `- [${title.replaceAll('_', ' ')}](https://www.wikidata.org/wiki/${item})`;
			}),
			''
		].join('\n'),
		'utf8'
	);

	const coarse = candidates.filter(candidate => candidate.coarse).length;
	for (const area of areas) {
		const count = candidates.filter(
			candidate => candidate.area === area
		).length;
		console.log(`${area}: ${count} candidates`);
	}
	console.log(
		`${candidates.length} candidates, ${coarse} coarse (${Math.round((coarse / Math.max(candidates.length, 1)) * 100)} %), ${undated.length} undated`
	);
}

main().catch((error: unknown) => {
	console.error(error);
	process.exitCode = 1;
});
