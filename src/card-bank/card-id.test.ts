import { describe, expect, it } from 'vitest';

import { cardIdFor, isCoarse } from '@/card-bank/card-id';

describe('cardIdFor', () => {
	it('gives the same id for the same item and date source', () => {
		const dateSource = { type: 'item', property: 'P585' } as const;
		expect(cardIdFor('Q48314', dateSource)).toBe(
			cardIdFor('Q48314', { ...dateSource })
		);
	});

	it('gives a different id for another date source of the same item', () => {
		expect(cardIdFor('Q517', { type: 'item', property: 'P569' })).not.toBe(
			cardIdFor('Q517', { type: 'item', property: 'P570' })
		);
	});

	it('returns a version 5 uuid', () => {
		expect(cardIdFor('Q1', { type: 'item', property: 'P585' })).toMatch(
			/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
		);
	});
});

describe('isCoarse', () => {
	it('treats anything coarser than a year as coarse', () => {
		expect(isCoarse('decade')).toBe(true);
		expect(isCoarse('million-years')).toBe(true);
		expect(isCoarse('year')).toBe(false);
		expect(isCoarse('day')).toBe(false);
	});
});
