import { z } from 'zod';

import { bankCardSchema, readBankFile } from '@/card-bank/bank-file';
import { runWithRetry } from '@/card-bank/commons/run-with-retry';
import { downloadCardImage } from '@/card-bank/commons/store-image';
import { fetchWikipediaLeads } from '@/card-bank/commons/wikipedia-lead';
import { fetchDateSourceNames } from '@/card-bank/pick-date';
import type { WikidataId } from '@/types';
import type { CatalogueEntry } from '@/wikidata/catalogue-types';
import { buildItemsDateQuery } from '@/wikidata/items-date-query';
import { parseCatalogueRows } from '@/wikidata/parse-catalogue';
import { runSparqlQuery } from '@/wikidata/query-service';

import { importBank } from './import-bank';
import { openScriptDatabase } from './script-database';

const itemsPerQuery = 100;

async function fetchEntries(items: WikidataId[]): Promise<CatalogueEntry[]> {
	const entries: CatalogueEntry[] = [];
	for (let start = 0; start < items.length; start += itemsPerQuery) {
		const query = buildItemsDateQuery(
			items.slice(start, start + itemsPerQuery),
			fetchDateSourceNames
		);
		const rows = await runWithRetry(() => runSparqlQuery(query));
		entries.push(...parseCatalogueRows(rows, fetchDateSourceNames));
	}
	return entries;
}

let downloaded = 0;

async function fetchImage(file: string) {
	// The batch import can wait: Wikimedia's throttling is retried with long pauses.
	const result = await downloadCardImage(file, {});
	if (!result) {
		return null;
	}
	downloaded++;
	if (downloaded % 50 === 0) {
		console.log(`${downloaded} images downloaded`);
	}
	return result;
}

async function main() {
	const bankCards = await readBankFile(
		'data/cards.json',
		z.array(bankCardSchema)
	);
	console.log(`Importing ${bankCards.length} cards`);
	const summary = await importBank(openScriptDatabase(), bankCards, {
		fetchEntries,
		fetchImage,
		fetchLeads: fetchWikipediaLeads
	});
	console.log(
		`inserted ${summary.inserted}, updated ${summary.updated}, unchanged ${summary.unchanged}, skipped ${summary.skipped.length}`
	);
	for (const { item, reason } of summary.skipped) {
		console.log(`  skipped ${item}: ${reason}`);
	}
}

main().catch((error: unknown) => {
	console.error(error);
	process.exitCode = 1;
});
