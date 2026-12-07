import type { StreakStats } from '@/game/types';

const millisecondsPerDay = 86_400_000;

export function utcDayOrdinal(date: Date) {
	return Math.floor(
		Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) /
			millisecondsPerDay
	);
}

export function calculateDailyStreak(
	completedDays: Date[],
	now: Date
): StreakStats {
	const days = [...new Set(completedDays.map(utcDayOrdinal))].toSorted(
		(first, second) => first - second
	);
	let best = 0;
	let run = 0;
	for (let index = 0; index < days.length; index += 1) {
		run = index > 0 && days[index] === days[index - 1]! + 1 ? run + 1 : 1;
		best = Math.max(best, run);
	}
	const latestDay = days.at(-1);
	let current = 0;
	if (latestDay !== undefined && latestDay >= utcDayOrdinal(now) - 1) {
		current = 1;
		for (let index = days.length - 1; index > 0; index -= 1) {
			if (days[index] !== days[index - 1]! + 1) break;
			current += 1;
		}
	}
	return { current, best };
}
