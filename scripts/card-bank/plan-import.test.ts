import { describe, expect, it } from 'vitest';

import type { BankCard } from '@/card-bank/bank-file';
import { cardIdFor } from '@/card-bank/card-id';

import { planImport } from './plan-import';

const card: BankCard = {
	wikidataItem: 'Q48314',
	dateSource: { type: 'item', property: 'P585' },
	title: 'Battle of Waterloo',
	area: 'history',
	commonsFile: 'Waterloo.jpg',
	wikipediaTitle: 'Battle_of_Waterloo'
};
const cardId = cardIdFor(card.wikidataItem, card.dateSource);
const goneId = '00000000-0000-4000-8000-00000000dead';

describe('planImport', () => {
	it('upserts every card in the file', () => {
		expect(planImport([card], []).upsert).toEqual([card]);
	});

	it('retires a card that is no longer in the file', () => {
		expect(
			planImport([card], [{ id: goneId, retiredAt: null, wikidataItem: 'Q1' }])
				.retire
		).toEqual([goneId]);
	});

	it('does not retire a card twice', () => {
		expect(
			planImport(
				[],
				[{ id: goneId, retiredAt: new Date(), wikidataItem: 'Q1' }]
			).retire
		).toEqual([]);
	});

	it('never retires a card an admin made by hand', () => {
		expect(
			planImport([], [{ id: goneId, retiredAt: null, wikidataItem: null }])
				.retire
		).toEqual([]);
	});

	it('brings back a retired card that is in the file again', () => {
		const plan = planImport(
			[card],
			[{ id: cardId, retiredAt: new Date(), wikidataItem: 'Q48314' }]
		);
		expect(plan.upsert).toEqual([card]);
		expect(plan.retire).toEqual([]);
	});
});
