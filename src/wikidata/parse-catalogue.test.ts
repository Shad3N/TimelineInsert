import { describe, expect, it } from 'vitest';

import type { DateSourceName } from '@/wikidata/date-sources';
import {
	parseCatalogueRows,
	parseTimelineDate
} from '@/wikidata/parse-catalogue';
import type { SparqlRow } from '@/wikidata/query-service';

describe('parseTimelineDate', () => {
	it('converts an astronomical BCE year to historical numbering', () => {
		expect(parseTimelineDate('-2559-00-00T00:00:00Z', 9, true)).toEqual({
			year: -2560,
			precision: 'year',
			approximate: true
		});
	});

	it('reads astronomical year 0 as 1 BCE', () => {
		expect(parseTimelineDate('+0000-00-00T00:00:00Z', 9, false)?.year).toBe(-1);
	});

	it('keeps month and day at day precision', () => {
		expect(parseTimelineDate('+1815-06-18T00:00:00Z', 11, false)).toEqual({
			year: 1815,
			month: 6,
			day: 18,
			precision: 'day',
			approximate: false
		});
	});

	it('drops month and day at century precision', () => {
		expect(parseTimelineDate('+1500-00-00T00:00:00Z', 7, false)).toEqual({
			year: 1500,
			precision: 'century',
			approximate: false
		});
	});

	it('accepts a year without a sign', () => {
		expect(parseTimelineDate('1969-07-20T00:00:00Z', 9, false)?.year).toBe(
			1969
		);
	});
});

const literal = (value: string) => ({ type: 'literal' as const, value });
const entity = (id: string) => ({
	type: 'uri' as const,
	value: `http://www.wikidata.org/entity/${id}`
});

function row(
	item: string,
	sourceIndex: number,
	date: string,
	extra: SparqlRow = {}
): SparqlRow {
	return {
		item: entity(item),
		sourceIndex: literal(String(sourceIndex)),
		label: literal(`Label ${item}`),
		date: literal(date),
		precision: literal('11'),
		sitelinks: literal('100'),
		...extra
	};
}

const names: DateSourceName[] = ['point-in-time', 'start', 'end'];

describe('parseCatalogueRows', () => {
	it('merges rows of one fact that repeat the same date', () => {
		const rows = [
			row('Q1', 0, '+1815-06-18T00:00:00Z', {
				image: literal(
					'http://commons.wikimedia.org/wiki/Special:FilePath/A.jpg'
				)
			}),
			row('Q1', 0, '+1815-06-18T00:00:00Z', {
				image: literal(
					'http://commons.wikimedia.org/wiki/Special:FilePath/B.jpg'
				)
			})
		];
		const entries = parseCatalogueRows(rows, names);
		expect(entries).toHaveLength(1);
		expect(entries[0]?.imageFileName).toBe('A.jpg');
	});

	it('drops a fact whose best statements give different dates', () => {
		const rows = [
			row('Q1', 0, '+1815-06-18T00:00:00Z'),
			row('Q1', 0, '+1816-06-18T00:00:00Z')
		];
		expect(parseCatalogueRows(rows, names)).toEqual([]);
	});

	it('keeps only the point in time when start and end are the same day', () => {
		const date = '+1815-06-18T00:00:00Z';
		const rows = [row('Q1', 0, date), row('Q1', 1, date), row('Q1', 2, date)];
		const entries = parseCatalogueRows(rows, names);
		expect(entries.map(entry => entry.dateSource)).toEqual([
			{ type: 'item', property: 'P585' }
		]);
	});
});
