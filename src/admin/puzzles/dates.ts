export const puzzleKinds = ['daily', 'weekly'] as const;
export type AdminPuzzleKind = (typeof puzzleKinds)[number];
export type PuzzleStatus = 'draft' | 'scheduled' | 'published';
export const maxPuzzleCardCount = 20;

const dayMilliseconds = 24 * 60 * 60 * 1000;

export type PuzzleWindow = {
	kind: AdminPuzzleKind;
	date: string;
	opensAt: Date;
	closesAt: Date;
};

export function canEditPuzzle(
	puzzle: Pick<PuzzleWindow, 'opensAt' | 'closesAt'> & {
		status: PuzzleStatus | null;
	},
	now: Date
): boolean {
	if (puzzle.status === null) return puzzle.closesAt > now;
	return puzzle.status === 'draft'
		? puzzle.closesAt > now
		: puzzle.opensAt > now;
}

export function utcDayStart(date: Date): Date {
	return new Date(
		Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
	);
}

export function dateString(date: Date): string {
	return date.toISOString().slice(0, 10);
}

export function puzzleWindowForDate(
	kind: AdminPuzzleKind,
	date: string
): PuzzleWindow {
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
	if (!match) throw new Error('Choose a valid UTC calendar date.');

	const year = Number(match[1]);
	const month = Number(match[2]);
	const day = Number(match[3]);
	const opensAt = new Date(Date.UTC(year, month - 1, day));
	if (dateString(opensAt) !== date) {
		throw new Error('Choose a valid UTC calendar date.');
	}
	if (kind === 'weekly' && opensAt.getUTCDay() !== 0) {
		throw new Error('Weekly challenges must open on a Sunday (UTC).');
	}

	return {
		kind,
		date,
		opensAt,
		closesAt: new Date(
			opensAt.getTime() + dayMilliseconds * (kind === 'daily' ? 1 : 7)
		)
	};
}

export function puzzleScheduleWindows(
	now: Date,
	dailyCount = 14,
	weeklyCount = 3
): { daily: PuzzleWindow[]; weekly: PuzzleWindow[] } {
	const today = utcDayStart(now);
	const thisSunday = new Date(
		today.getTime() - today.getUTCDay() * dayMilliseconds
	);

	return {
		daily: Array.from({ length: dailyCount }, (_, index) => {
			const day = new Date(today.getTime() + index * dayMilliseconds);
			return puzzleWindowForDate('daily', dateString(day));
		}),
		weekly: Array.from({ length: weeklyCount }, (_, index) => {
			const sunday = new Date(
				thisSunday.getTime() + index * 7 * dayMilliseconds
			);
			return puzzleWindowForDate('weekly', dateString(sunday));
		})
	};
}
