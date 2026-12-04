import { v5 as uuidV5 } from 'uuid';

import type { CardDateSource, DatePrecision, UUID, WikidataId } from '@/types';

/** Namespace of card ids, so the same Wikidata fact always gets the same id. */
export const cardIdNamespace = '6f1f6c8e-6a0b-5b55-9f7e-1c3b0d2c7a10';

/** The card id of a Wikidata fact: a version 5 uuid of its item and date source. */
export function cardIdFor(
	wikidataItem: WikidataId,
	dateSource: CardDateSource
): UUID {
	return uuidV5(
		JSON.stringify([wikidataItem, dateSource]),
		cardIdNamespace
	) as UUID;
}

const finePrecisions: ReadonlySet<DatePrecision> = new Set([
	'year',
	'month',
	'day'
]);

/** Whether a date is less precise than a year, such as a decade or a century. */
export function isCoarse(precision: DatePrecision): boolean {
	return !finePrecisions.has(precision);
}
