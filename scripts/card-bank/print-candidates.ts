import { z } from 'zod';

import { type Area, areas } from '@/card-bank/areas';
import { candidateSchema, readBankFile } from '@/card-bank/bank-file';
import type { TimelineDate } from '@/types';

/** A short date for reviewing: year with BC, "c." when approximate, and the precision when coarse. */
function formatDate(date: TimelineDate): string {
	const year = date.year < 0 ? `${-date.year} BC` : String(date.year);
	const coarse = ['year', 'month', 'day'].includes(date.precision)
		? ''
		: ` (${date.precision})`;
	return `${date.approximate ? 'c. ' : ''}${year}${coarse}`;
}

async function main() {
	const area = process.argv[2] as Area;
	if (!areas.includes(area)) {
		throw new Error(`Usage: pnpm cards:print <${areas.join('|')}>`);
	}
	const candidates = (
		await readBankFile('data/candidates.json', z.array(candidateSchema))
	)
		.filter(candidate => candidate.area === area)
		.toSorted((first, second) => second.sitelinks - first.sitelinks);
	for (const candidate of candidates) {
		console.log(
			[
				candidate.wikidataItem,
				formatDate(candidate.date),
				candidate.title,
				candidate.sitelinks,
				candidate.description ?? ''
			].join(' | ')
		);
	}
}

main().catch((error: unknown) => {
	console.error(error);
	process.exitCode = 1;
});
