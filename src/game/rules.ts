import type { DatePrecision, TimelineDate } from '@/types';

import type {
	DateComparisonMode,
	ScoreBreakdown,
	ScoreLine,
	TimelineEntry
} from './types';

export function needsYearComparison(precision: DatePrecision): boolean {
	return precision !== 'month' && precision !== 'day';
}

export function dateComparisonModeForCards(
	cards: readonly { precision: DatePrecision }[]
): DateComparisonMode {
	return cards.some(card => needsYearComparison(card.precision))
		? 'year'
		: 'full-date';
}

const pointsByAttempt = [3, 2, 1] as const;
const mistakePoints = -1;
const timeBonuses = [
	{ limitMilliseconds: 3000, points: 2 },
	{ limitMilliseconds: 5000, points: 1 }
] as const;

function toScoreLine(count: number, pointsEach: number): ScoreLine {
	return { count, pointsEach, subtotal: count * pointsEach };
}

function toScoreBreakdown(
	counts: Record<
		'placed' | 'cardDifficulty' | 'mistakes' | 'fast' | 'veryFast',
		number
	>
): ScoreBreakdown {
	const placed = toScoreLine(counts.placed, pointsByAttempt[0]);
	const cardDifficulty = {
		count: counts.placed,
		subtotal: counts.cardDifficulty
	};
	const mistakes = toScoreLine(counts.mistakes, mistakePoints);
	const fast = toScoreLine(counts.fast, 1);
	const veryFast = toScoreLine(counts.veryFast, 2);
	return {
		placed,
		cardDifficulty,
		mistakes,
		fast,
		veryFast,
		total:
			placed.subtotal +
			cardDifficulty.subtotal +
			mistakes.subtotal +
			fast.subtotal +
			veryFast.subtotal
	};
}

export const emptyScoreBreakdown = toScoreBreakdown({
	placed: 0,
	cardDifficulty: 0,
	mistakes: 0,
	fast: 0,
	veryFast: 0
});

export function scorePlacement({
	previous,
	isCorrect,
	previousAttemptCount,
	elapsedMilliseconds,
	timelineLength
}: {
	previous: ScoreBreakdown;
	isCorrect: boolean;
	previousAttemptCount: number;
	elapsedMilliseconds: number;
	timelineLength: number;
}) {
	const timeBonus =
		isCorrect && previousAttemptCount === 0
			? (timeBonuses.find(
					({ limitMilliseconds }) => elapsedMilliseconds <= limitMilliseconds
				)?.points ?? 0)
			: 0;
	const scoreBreakdown = toScoreBreakdown({
		placed: previous.placed.count + (isCorrect ? 1 : 0),
		cardDifficulty:
			previous.cardDifficulty.subtotal +
			(isCorrect ? Math.ceil(timelineLength / 2) : 0),
		mistakes:
			previous.mistakes.count +
			(!isCorrect && previousAttemptCount < pointsByAttempt.length ? 1 : 0),
		fast: previous.fast.count + (timeBonus === 1 ? 1 : 0),
		veryFast: previous.veryFast.count + (timeBonus === 2 ? 1 : 0)
	});

	return {
		scoreBreakdown,
		timeBonus: timeBonus as 0 | 1 | 2
	};
}

/** Negative means first is earlier than second; absent month/day count as zero. */
function compareDates(
	first: TimelineDate,
	second: TimelineDate,
	comparisonMode: DateComparisonMode
) {
	const fields =
		comparisonMode === 'year'
			? (['year'] as const)
			: (['year', 'month', 'day'] as const);
	for (const field of fields) {
		const difference = (first[field] ?? 0) - (second[field] ?? 0);
		if (difference !== 0) return difference;
	}
	return 0;
}

/** Returns the inclusive range of valid gaps for a date on the current timeline. */
export function findCorrectGapRange(
	timeline: Pick<TimelineEntry, 'date'>[],
	date: TimelineDate,
	comparisonMode: DateComparisonMode
) {
	const compareToDate = (entry: Pick<TimelineEntry, 'date'>) =>
		compareDates(entry.date, date, comparisonMode);
	return {
		first: timeline.filter(entry => compareToDate(entry) < 0).length,
		last: timeline.findLastIndex(entry => compareToDate(entry) <= 0) + 1
	};
}
