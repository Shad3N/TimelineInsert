import { describe, expect, it } from 'vitest';

import { getWikipediaUrl } from './wikipedia-url';

describe('getWikipediaUrl', () => {
	it('links the English article with the title encoded', () => {
		expect(getWikipediaUrl('Snow_White_and_the_Seven_Dwarfs_(film)')).toBe(
			'https://en.wikipedia.org/wiki/Snow_White_and_the_Seven_Dwarfs_(film)'
		);
		expect(getWikipediaUrl('Antoine_Lavoisier?_&_more')).toBe(
			'https://en.wikipedia.org/wiki/Antoine_Lavoisier%3F_%26_more'
		);
		expect(getWikipediaUrl('Émile_Zola')).toBe(
			'https://en.wikipedia.org/wiki/%C3%89mile_Zola'
		);
	});
});
