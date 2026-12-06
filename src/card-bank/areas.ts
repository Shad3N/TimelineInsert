/** Areas a card belongs to, taken from the sections of Wikipedia's level-4 vital articles. */
export const areas = [
	'history',
	'people',
	'arts',
	'philosophy-religion',
	'society',
	'science',
	'technology',
	'geography',
	'everyday-life'
] as const;

export type Area = (typeof areas)[number];
