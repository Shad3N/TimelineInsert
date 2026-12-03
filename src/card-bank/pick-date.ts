import type { Area } from '@/card-bank/areas';
import type { BankCard, Candidate, Rejected } from '@/card-bank/bank-file';
import { isCoarse } from '@/card-bank/card-id';
import type { CardDateSource, DatePrecision, WikidataId } from '@/types';
import type { CatalogueEntry } from '@/wikidata/catalogue-types';
import {
	type DateSourceName,
	dateSourcesByName
} from '@/wikidata/date-sources';

/**
 * Date sources the candidate fetch asks for: every date on the item. Taking office is left out:
 * people hold many minor positions, and the picked one would be arbitrary.
 */
export const fetchDateSourceNames: DateSourceName[] = [
	'point-in-time',
	'start',
	'end',
	'inception',
	'dissolution',
	'opening',
	'birth',
	'death',
	'publication',
	'discovery',
	'first-flight',
	'service-entry',
	'service-retirement',
	'launch',
	'effective-date'
];

/** Which date becomes the card when an item has several, best first. */
export const datePriority: DateSourceName[] = [
	'point-in-time',
	'start',
	'publication',
	'discovery',
	'first-flight',
	'launch',
	'effective-date',
	'opening',
	'inception',
	'birth',
	'end',
	'dissolution',
	'death',
	'service-entry',
	'service-retirement'
];

const precisionRank: Record<DatePrecision, number> = {
	'billion-years': 0,
	'hundred-million-years': 1,
	'ten-million-years': 2,
	'million-years': 3,
	'hundred-thousand-years': 4,
	'ten-thousand-years': 5,
	'millennium': 6,
	'century': 7,
	'decade': 8,
	'year': 9,
	'month': 10,
	'day': 11
};

function dateSourceName(dateSource: CardDateSource): DateSourceName | null {
	for (const [name, source] of Object.entries(dateSourcesByName)) {
		const matches =
			source.type === 'item'
				? dateSource.type === 'item' && dateSource.property === source.property
				: dateSource.type === 'statement' &&
					dateSource.statementProperty === source.statementProperty &&
					dateSource.qualifierProperty === source.qualifierProperty;
		if (matches) {
			return name as DateSourceName;
		}
	}
	return null;
}

function priorityOf(entry: CatalogueEntry): number {
	const name = dateSourceName(entry.dateSource);
	const index = name ? datePriority.indexOf(name) : -1;
	return index === -1 ? datePriority.length : index;
}

/**
 * The entry that becomes an item's card: the first date source in `datePriority`,
 * and among entries of that source the most precise date.
 */
export function pickCardDate(
	entries: readonly CatalogueEntry[]
): CatalogueEntry | null {
	return (
		entries.toSorted(
			(first, second) =>
				priorityOf(first) - priorityOf(second) ||
				precisionRank[second.date.precision] -
					precisionRank[first.date.precision]
		)[0] ?? null
	);
}

/**
 * Turns the fetched facts into one candidate per item. Items without an image, already
 * rejected or already approved are left out; items without any date are listed as undated.
 */
export function buildCandidates(input: {
	items: Map<WikidataId, { area: Area; wikipediaTitle: string }>;
	entries: CatalogueEntry[];
	rejected: Rejected;
	approved: BankCard[];
}): { candidates: Candidate[]; undated: WikidataId[] } {
	const approvedItems = new Set(input.approved.map(card => card.wikidataItem));
	const entriesByItem = Map.groupBy(input.entries, entry => entry.item);
	const candidates: Candidate[] = [];
	const undated: WikidataId[] = [];
	for (const [item, { area, wikipediaTitle }] of input.items) {
		if (Object.hasOwn(input.rejected, item) || approvedItems.has(item)) {
			continue;
		}
		const picked = pickCardDate(entriesByItem.get(item) ?? []);
		if (!picked) {
			undated.push(item);
			continue;
		}
		if (!picked.imageFileName) {
			continue;
		}
		candidates.push({
			wikidataItem: item,
			dateSource: picked.dateSource,
			title: picked.title,
			area,
			commonsFile: picked.imageFileName,
			label: picked.label,
			description: picked.description,
			date: picked.date,
			sitelinks: picked.sitelinks,
			wikipediaTitle,
			coarse: isCoarse(picked.date.precision)
		});
	}
	candidates.sort(
		(first, second) =>
			first.area.localeCompare(second.area) ||
			second.sitelinks - first.sitelinks
	);
	return { candidates, undated };
}
