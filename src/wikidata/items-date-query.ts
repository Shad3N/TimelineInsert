import type { WikidataId } from '@/types';
import {
	type DateSourceName,
	dateSourcesByName
} from '@/wikidata/date-sources';
import {
	approximateDateQualifier,
	buildDateSourcePattern
} from '@/wikidata/sparql-patterns';

const wikidataIdPattern = /^Q\d+$/;

/**
 * SPARQL for the dated facts of the given items, in the shape `parseCatalogueRows` reads:
 * `?sourceIndex` in each row indexes `names`.
 *
 * @throws {RangeError} When an id is not a Wikidata item id.
 */
export function buildItemsDateQuery(
	items: readonly WikidataId[],
	names: readonly DateSourceName[]
): string {
	const values = items
		.map(item => {
			if (!wikidataIdPattern.test(item)) {
				throw new RangeError(`Not a Wikidata item id: ${item}`);
			}
			return `wd:${item}`;
		})
		.join(' ');
	const dateSourcePatterns = names.map((name, index) =>
		buildDateSourcePattern(dateSourcesByName[name], index)
	);
	return `SELECT ?item ?sourceIndex ?statementValue ?statementValueLabel ?date ?precision ?calendar ?approximate ?label ?description ?image ?sitelinks WHERE {
	hint:Query hint:optimizer "None" .
	VALUES ?item { ${values} }
	?item wikibase:sitelinks ?sitelinks .
	${dateSourcePatterns.join('\n\tUNION\n\t')}
	?dateNode wikibase:timeValue ?date ; wikibase:timePrecision ?precision ; wikibase:timeCalendarModel ?calendar .
	OPTIONAL { ?statement ${approximateDateQualifier} . BIND(true AS ?approximate) }
	?item rdfs:label ?label . FILTER(LANG(?label) = "en")
	OPTIONAL { ?item schema:description ?description . FILTER(LANG(?description) = "en") }
	OPTIONAL { ?item wdt:P18 ?image }
}`;
}
