import type { UUID } from '@/types';

import type { PlayerComparison } from './types';

const playerCount = 2000;
const maximumScorePerCard = 5;
const fastestDurationMilliseconds = 13_251;
const slowestCurveDurationMilliseconds = 208_469;
const medianDurationMilliseconds = 82_924;

/** The player count at each exact score of a puzzle with five cards. */
const fiveCardScoreCounts = [
	0, 0, 0, 0, 1, 3, 6, 8, 25, 44, 63, 84, 129, 137, 142, 155, 173, 168, 157,
	145, 151, 126, 90, 64, 44, 32, 22, 14, 8, 5, 4, 0, 0, 0, 0
];

/** The highest score of a puzzle: every card placed first try and fast, each weighing half the timeline before it, rounded up. */
function findMaximumScore(cardCount: number) {
	return Array.from({ length: cardCount }, (_, index) => index + 1).reduce(
		(total, timelineLength) =>
			total + maximumScorePerCard + Math.ceil(timelineLength / 2),
		0
	);
}

/** The density of game durations, evenly spaced from the fastest duration to the slowest of the curve. */
const durationDensities = [
	1.7, 2.4, 3.1, 3.9, 4.7, 5.5, 6.2, 6.8, 7.3, 7.8, 8, 8.2, 8.4, 8.4, 8.4, 8.4,
	8.4, 8.3, 8.3, 8.2, 8.1, 7.9, 7.7, 7.4, 7.1, 6.8, 6.5, 6.2, 5.9, 5.7, 5.5,
	5.3, 5.2, 5.1, 5, 4.9, 4.8, 4.7, 4.6, 4.5, 4.3, 4.1, 3.9, 3.7, 3.6, 3.4, 3.2,
	3, 2.8, 2.7, 2.5, 2.4, 2.2, 2.1, 2, 1.8, 1.7, 1.6, 1.5, 1.4, 1.3, 1.2, 1.1, 1
];

/** The player count with 1, 2, 3, 4 and 5 or more tries, for each hand card in the order dealt. */
const tryCountsByCard = [
	[1461, 539, 0, 0, 0],
	[1350, 331, 319, 0, 0],
	[1270, 252, 243, 235, 0],
	[1170, 226, 196, 200, 208],
	[1164, 157, 177, 175, 327]
];

const durationCurve = durationDensities.map((density, index) => ({
	durationMilliseconds:
		fastestDurationMilliseconds +
		((slowestCurveDurationMilliseconds - fastestDurationMilliseconds) * index) /
			(durationDensities.length - 1),
	density
}));

function toPercent(count: number, total: number) {
	return Math.round((100 * count) / total);
}

function sum(numbers: number[]) {
	return numbers.reduce((total, number) => total + number, 0);
}

/** Compares a finished game with fixed players. `cardIds` lists the hand cards in the order they were dealt. */
export function compareWithPlayers(
	cardIds: UUID[],
	own: { score: number; durationMilliseconds: number }
): PlayerComparison {
	const scoreCounts = fiveCardScoreCounts.slice(
		0,
		findMaximumScore(cardIds.length) + 1
	);
	let countedPlayers = 0;
	return {
		playerCount,
		scoreCounts,
		bestScore: scoreCounts.findLastIndex(count => count > 0),
		medianScore: scoreCounts.findIndex(
			count => (countedPlayers += count) > sum(scoreCounts) / 2
		),
		beatenScorePercent: toPercent(
			sum(scoreCounts.slice(0, own.score)),
			playerCount
		),
		beatenTimePercent: toPercent(
			sum(
				durationCurve
					.filter(
						({ durationMilliseconds }) =>
							durationMilliseconds > own.durationMilliseconds
					)
					.map(({ density }) => density)
			),
			sum(durationDensities)
		),
		medianDurationMilliseconds,
		fastestDurationMilliseconds,
		durationCurve,
		cards: cardIds.map((cardId, cardIndex) => ({
			cardId,
			firstTryPercent: toPercent(tryCountsByCard[cardIndex]![0]!, playerCount),
			tryCounts: tryCountsByCard[cardIndex]!
		}))
	};
}
