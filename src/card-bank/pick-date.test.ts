import { describe, expect, it } from 'vitest';

import type { BankCard } from '@/card-bank/bank-file';
import { buildCandidates, pickCardDate } from '@/card-bank/pick-date';
import type { CardDateSource, WikidataId } from '@/types';
import type { CatalogueEntry } from '@/wikidata/catalogue-types';

function entry(
	item: WikidataId,
	property: `P${number}`,
	extra: Partial<CatalogueEntry> = {}
): CatalogueEntry {
	return {
		item,
		dateSource: { type: 'item', property },
		label: `Label ${item}`,
		title: `Title ${item} ${property}`,
		description: null,
		date: { year: 1815, precision: 'year', approximate: false },
		imageFileName: `${item}.jpg`,
		sitelinks: 100,
		...extra
	};
}

const pointInTime: CardDateSource = { type: 'item', property: 'P585' };

describe('pickCardDate', () => {
	it('prefers the point in time over the inception', () => {
		const picked = pickCardDate([entry('Q1', 'P571'), entry('Q1', 'P585')]);
		expect(picked?.dateSource).toEqual(pointInTime);
	});

	it('prefers the birth over the death', () => {
		const picked = pickCardDate([entry('Q1', 'P570'), entry('Q1', 'P569')]);
		expect(picked?.dateSource).toEqual({ type: 'item', property: 'P569' });
	});

	it('returns null without entries', () => {
		expect(pickCardDate([])).toBeNull();
	});
});

describe('buildCandidates', () => {
	const items = new Map([
		['Q1', { area: 'history', wikipediaTitle: 'One' }],
		['Q2', { area: 'history', wikipediaTitle: 'Two' }],
		['Q3', { area: 'history', wikipediaTitle: 'Three' }],
		['Q4', { area: 'history', wikipediaTitle: 'Four' }],
		['Q5', { area: 'arts', wikipediaTitle: 'Five' }],
		['Q6', { area: 'history', wikipediaTitle: 'Six' }]
	] as const);
	const approved: BankCard[] = [
		{
			wikidataItem: 'Q4',
			dateSource: pointInTime,
			title: 'Four',
			area: 'history',
			commonsFile: 'Q4.jpg',
			wikipediaTitle: 'Four'
		}
	];

	const { candidates, undated } = buildCandidates({
		items: new Map(items),
		entries: [
			entry('Q1', 'P585', { sitelinks: 50 }),
			entry('Q2', 'P585', { imageFileName: null }),
			entry('Q3', 'P585'),
			entry('Q4', 'P585'),
			entry('Q5', 'P585', {
				date: { year: 1500, precision: 'century', approximate: false }
			}),
			entry('Q6', 'P585', { sitelinks: 200 })
		],
		rejected: { Q3: 'obscure' },
		approved
	});

	it('drops imageless, rejected and approved items', () => {
		expect(candidates.map(candidate => candidate.wikidataItem)).not.toContain(
			'Q2'
		);
		expect(candidates.map(candidate => candidate.wikidataItem)).not.toContain(
			'Q3'
		);
		expect(candidates.map(candidate => candidate.wikidataItem)).not.toContain(
			'Q4'
		);
	});

	it('lists items without any date as undated', () => {
		const result = buildCandidates({
			items: new Map([['Q9', { area: 'history', wikipediaTitle: 'Nine' }]]),
			entries: [],
			rejected: {},
			approved: []
		});
		expect(result.undated).toEqual(['Q9']);
		expect(undated).toEqual([]);
	});

	it('marks a century date as coarse', () => {
		expect(
			candidates.find(candidate => candidate.wikidataItem === 'Q5')?.coarse
		).toBe(true);
	});

	it('sorts by area, then by sitelinks descending', () => {
		expect(candidates.map(candidate => candidate.wikidataItem)).toEqual([
			'Q5',
			'Q6',
			'Q1'
		]);
	});

	it('fills the candidate from the picked entry', () => {
		expect(
			candidates.find(candidate => candidate.wikidataItem === 'Q6')
		).toEqual({
			wikidataItem: 'Q6',
			dateSource: pointInTime,
			title: 'Title Q6 P585',
			area: 'history',
			commonsFile: 'Q6.jpg',
			label: 'Label Q6',
			description: null,
			date: { year: 1815, precision: 'year', approximate: false },
			sitelinks: 200,
			wikipediaTitle: 'Six',
			coarse: false
		});
	});
});
