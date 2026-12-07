import { describe, expect, it } from 'vitest';

import type { Candidate } from '@/card-bank/bank-file';
import type { WikidataId } from '@/types';

import { applyReview } from './apply-review';

function candidate(item: WikidataId): Candidate {
	return {
		wikidataItem: item,
		dateSource: { type: 'item', property: 'P585' },
		title: `Template ${item}`,
		area: 'history',
		commonsFile: `${item}.jpg`,
		wikipediaTitle: `Article_${item}`,
		label: `Label ${item}`,
		description: null,
		date: { year: 1815, precision: 'year', approximate: false },
		sitelinks: 100,
		coarse: false
	};
}

const candidates = [candidate('Q1'), candidate('Q2'), candidate('Q3')];
const empty = { cards: [], rejected: {} };

describe('applyReview', () => {
	it('turns accepted candidates into bank cards, with title overrides', () => {
		const { cards } = applyReview(
			{ accept: ['Q1', 'Q2'], reject: {}, titles: { Q2: 'Better title' } },
			candidates,
			empty
		);
		expect(cards).toEqual([
			{
				wikidataItem: 'Q1',
				dateSource: { type: 'item', property: 'P585' },
				title: 'Template Q1',
				area: 'history',
				commonsFile: 'Q1.jpg',
				wikipediaTitle: 'Article_Q1'
			},
			expect.objectContaining({ wikidataItem: 'Q2', title: 'Better title' })
		]);
	});

	it('merges rejections with their reasons into the existing list', () => {
		const { rejected } = applyReview(
			{ accept: [], reject: { Q3: 'obscure' }, titles: {} },
			candidates,
			{ cards: [], rejected: { Q9: 'duplicate' } }
		);
		expect(rejected).toEqual({ Q9: 'duplicate', Q3: 'obscure' });
	});

	it('replaces an existing card of the same item instead of adding a second', () => {
		const first = applyReview(
			{ accept: ['Q1'], reject: {}, titles: {} },
			candidates,
			empty
		);
		const second = applyReview(
			{ accept: ['Q1'], reject: {}, titles: { Q1: 'New' } },
			candidates,
			first
		);
		expect(second.cards).toHaveLength(1);
		expect(second.cards[0]?.title).toBe('New');
	});

	it('refuses an item both accepted and rejected', () => {
		expect(() =>
			applyReview(
				{ accept: ['Q1'], reject: { Q1: 'obscure' }, titles: {} },
				candidates,
				empty
			)
		).toThrow(/Q1/);
	});

	it('refuses an item that is not a candidate', () => {
		expect(() =>
			applyReview({ accept: ['Q7'], reject: {}, titles: {} }, candidates, empty)
		).toThrow(/Q7/);
	});
});
