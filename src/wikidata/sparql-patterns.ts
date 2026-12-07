import type { CatalogueDateSource } from '@/wikidata/catalogue-types';

/** Statement qualifier marking a date as approximate: sourcing circumstances = circa. */
export const approximateDateQualifier = 'pq:P1480 wd:Q5727902';

/**
 * Builds the SPARQL pattern matching one date source. Every match binds `?statement`,
 * `?dateNode` and `?sourceIndex`; a date on another statement also binds `?statementValue`
 * and, when it has an English label, `?statementValueLabel`.
 */
export function buildDateSourcePattern(
	dateSource: CatalogueDateSource,
	sourceIndex: number
): string {
	if (dateSource.type === 'item') {
		return `{
		?item p:${dateSource.property} ?statement .
		?statement a wikibase:BestRank ; psv:${dateSource.property} ?dateNode .
		BIND(${sourceIndex} AS ?sourceIndex)
	}`;
	}
	return `{
		?item p:${dateSource.statementProperty} ?statement .
		?statement a wikibase:BestRank ;
			ps:${dateSource.statementProperty} ?statementValue ;
			pqv:${dateSource.qualifierProperty} ?dateNode .
		OPTIONAL { ?statementValue rdfs:label ?statementValueLabel . FILTER(LANG(?statementValueLabel) = "en") }
		BIND(${sourceIndex} AS ?sourceIndex)
	}`;
}
