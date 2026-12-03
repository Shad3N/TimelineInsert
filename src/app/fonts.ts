import { Crimson_Pro, IM_Fell_English } from 'next/font/google';

export const titleFont = IM_Fell_English({
	variable: '--font-im-fell-english',
	weight: '400',
	style: ['normal', 'italic'],
	subsets: ['latin']
});

export const bodyFont = Crimson_Pro({
	variable: '--font-crimson-pro',
	subsets: ['latin']
});
