import type { DatePrecision, TimelineDate } from '@/types';

/** Periods of the timeline, the same names the game uses. */
export const eras = [
	'ancient',
	'medieval',
	'early-modern',
	'modern',
	'contemporary'
] as const;

export type Era = (typeof eras)[number];

/** First year of each era after the first; an era ends where the next begins. */
const eraStarts: readonly [Era, number][] = [
	['medieval', 500],
	['early-modern', 1500],
	['modern', 1800],
	['contemporary', 1946]
];

/** The era a year falls in; negative years are BCE. */
export function eraOf(year: number): Era {
	let era: Era = 'ancient';
	for (const [name, start] of eraStarts) {
		if (year >= start) {
			era = name;
		}
	}
	return era;
}

/** Years of an era: `from` inclusive, `to` exclusive, `null` where it is open. */
export function eraYearRange(era: Era): {
	from: number | null;
	to: number | null;
} {
	const index = eras.indexOf(era);
	return {
		from: index === 0 ? null : (eraStarts[index - 1]?.[1] ?? null),
		to: eraStarts[index]?.[1] ?? null
	};
}

const monthNames = [
	'January',
	'February',
	'March',
	'April',
	'May',
	'June',
	'July',
	'August',
	'September',
	'October',
	'November',
	'December'
];

const deepTimePrecisions: ReadonlySet<DatePrecision> = new Set([
	'billion-years',
	'hundred-million-years',
	'ten-million-years',
	'million-years',
	'hundred-thousand-years',
	'ten-thousand-years'
]);

/** Year the "years ago" of deep-time dates count from. */
const presentYear = 2000;

function ordinal(value: number): string {
	const lastTwo = value % 100;
	const suffix =
		lastTwo >= 11 && lastTwo <= 13
			? 'th'
			: (({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[
					value % 10
				] ?? 'th');
	return `${value}${suffix}`;
}

function oneDecimal(value: number): string {
	return String(Math.round(value * 10) / 10);
}

function yearsAgo(year: number): string {
	const ago = presentYear - year;
	if (ago >= 1e9) {
		return `${oneDecimal(ago / 1e9)} billion years ago`;
	}
	if (ago >= 1e6) {
		return `${oneDecimal(ago / 1e6)} million years ago`;
	}
	return `${ago.toLocaleString('en-US')} years ago`;
}

/** The nth century or millennium a year belongs to, for a span of `unit` years. */
function spanNumber(year: number, unit: number): number {
	return year > 0 ? Math.floor(year / unit) + 1 : Math.ceil(-year / unit);
}

/**
 * A card date as the game shows it: "490 BCE", "15 April 1452", "16th century",
 * "1450s", "1.9 million years ago", with "c." when the date is approximate.
 */
export function formatCardDate(date: TimelineDate): string {
	const era = date.year < 0 ? ' BCE' : '';
	const absoluteYear = Math.abs(date.year);
	let text: string;
	if (deepTimePrecisions.has(date.precision)) {
		text = yearsAgo(date.year);
	} else if (date.precision === 'millennium') {
		text = `${ordinal(spanNumber(date.year, 1000))} millennium${era}`;
	} else if (date.precision === 'century') {
		text = `${ordinal(spanNumber(date.year, 100))} century${era}`;
	} else if (date.precision === 'decade') {
		text = `${absoluteYear - (absoluteYear % 10)}s${era}`;
	} else {
		const month =
			date.month && date.precision !== 'year'
				? monthNames[date.month - 1]
				: undefined;
		const day = date.precision === 'day' ? date.day : undefined;
		text = [day, month, `${absoluteYear}${era}`]
			.filter(part => part !== undefined)
			.join(' ');
	}
	return date.approximate ? `c. ${text}` : text;
}
