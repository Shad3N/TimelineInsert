import { and, asc, eq, isNotNull } from 'drizzle-orm';

import { playerGameEvents, playerGames, puzzles } from '@/database/schema';
import type { AppDatabase } from '@/database/test-database';
import { achievementThresholds, type AchievementId } from '@/game/achievements';
import { isArchiveGame } from '@/game/archive-rule';

import { getPlayedGamesFromDatabase } from './played-games';
import { calculateDailyStreak, utcDayOrdinal } from './streak';
import type { ProfileData } from './types';

type DatabaseExecutor = Pick<AppDatabase, 'select'>;

type ProfileGame = {
	kind: 'daily' | 'weekly';
	opensAt: Date;
	status: 'in_progress' | 'completed';
	finishedAt: Date | null;
	durationMilliseconds: number | null;
	mistakeCardCount: number;
	isArchive: boolean;
};

type CompletedProfileGame = Omit<
	ProfileGame,
	'status' | 'finishedAt' | 'durationMilliseconds'
> & {
	status: 'completed';
	finishedAt: Date;
	durationMilliseconds: number;
};

function isCompletedGame(game: ProfileGame): game is CompletedProfileGame {
	return (
		game.status === 'completed' &&
		game.finishedAt !== null &&
		game.durationMilliseconds !== null
	);
}

function formatEarnedOn(date: Date) {
	return date.toLocaleDateString('en-GB', {
		day: 'numeric',
		month: 'short',
		timeZone: 'UTC'
	});
}

function getAchievementDates(
	games: CompletedProfileGame[],
	attempts: {
		attemptNumber: number | null;
		isCorrect: boolean | null;
		occurredAt: Date;
	}[]
) {
	const earned: { id: AchievementId; date: Date }[] = [];
	const firstGame = games
		.toSorted(
			(first, second) =>
				first.finishedAt.getTime() - second.finishedAt.getTime()
		)
		.at(0);
	if (firstGame) earned.push({ id: 'first-steps', date: firstGame.finishedAt });

	const dailyGames = games
		.filter(game => game.kind === 'daily' && !game.isArchive)
		.toSorted(
			(first, second) => first.opensAt.getTime() - second.opensAt.getTime()
		);
	let run = 0;
	let previousDay = Number.NEGATIVE_INFINITY;
	for (const game of dailyGames) {
		const day = utcDayOrdinal(game.opensAt);
		run = day === previousDay + 1 ? run + 1 : 1;
		previousDay = day;
		if (run === achievementThresholds.weekInTimeDays) {
			earned.push({ id: 'week-in-time', date: game.finishedAt });
			break;
		}
	}

	const firstTrySuccesses = attempts
		.filter(
			attempt => attempt.attemptNumber === 1 && attempt.isCorrect === true
		)
		.toSorted(
			(first, second) =>
				first.occurredAt.getTime() - second.occurredAt.getTime()
		);
	const sharpEye =
		firstTrySuccesses[achievementThresholds.sharpEyeFirstTryCards - 1];
	if (sharpEye) earned.push({ id: 'sharp-eye', date: sharpEye.occurredAt });

	const flawlessGame = games
		.filter(game => game.mistakeCardCount === 0)
		.toSorted(
			(first, second) =>
				first.finishedAt.getTime() - second.finishedAt.getTime()
		)
		.at(0);
	if (flawlessGame)
		earned.push({ id: 'flawless', date: flawlessGame.finishedAt });

	const swiftGame = games
		.filter(
			game =>
				game.durationMilliseconds < achievementThresholds.swiftMilliseconds
		)
		.toSorted(
			(first, second) =>
				first.finishedAt.getTime() - second.finishedAt.getTime()
		)
		.at(0);
	if (swiftGame) earned.push({ id: 'swift', date: swiftGame.finishedAt });

	return earned
		.toSorted((first, second) => first.date.getTime() - second.date.getTime())
		.map(({ id, date }) => ({ id, earnedOn: formatEarnedOn(date) }));
}

export async function getProfileDataFromDatabase(
	database: DatabaseExecutor,
	playerId: string,
	now: Date
): Promise<ProfileData> {
	const [playedGames, gameRows, attempts] = await Promise.all([
		getPlayedGamesFromDatabase(database, playerId),
		database
			.select({
				kind: puzzles.kind,
				opensAt: puzzles.opensAt,
				status: playerGames.status,
				finishedAt: playerGames.finishedAt,
				durationMilliseconds: playerGames.durationMilliseconds,
				mistakeCardCount: playerGames.mistakeCardCount,
				isArchive: isArchiveGame
			})
			.from(playerGames)
			.innerJoin(puzzles, eq(playerGames.puzzleId, puzzles.id))
			.where(
				and(
					eq(playerGames.playerId, playerId),
					isNotNull(playerGames.startedAt)
				)
			),
		database
			.select({
				attemptNumber: playerGameEvents.attemptNumber,
				isCorrect: playerGameEvents.isCorrect,
				occurredAt: playerGameEvents.occurredAt
			})
			.from(playerGameEvents)
			.innerJoin(playerGames, eq(playerGameEvents.gameId, playerGames.id))
			.where(
				and(
					eq(playerGames.playerId, playerId),
					eq(playerGameEvents.type, 'placement_attempted')
				)
			)
			.orderBy(
				asc(playerGameEvents.occurredAt),
				asc(playerGameEvents.gameId),
				asc(playerGameEvents.sequence)
			)
	]);

	const completedGames = gameRows.filter(isCompletedGame);
	const completedDailyGames = completedGames.filter(
		game => game.kind === 'daily' && !game.isArchive
	);
	const streak = calculateDailyStreak(
		completedDailyGames.map(game => game.opensAt),
		now
	);
	const firstTryAttempts = attempts.filter(
		attempt => attempt.attemptNumber === 1
	);
	const firstTrySuccessCount = firstTryAttempts.filter(
		attempt => attempt.isCorrect === true
	).length;

	return {
		stats: {
			played: playedGames.length,
			dayStreak: streak.current,
			bestStreak: streak.best,
			firstTryRate: firstTryAttempts.length
				? Math.round((100 * firstTrySuccessCount) / firstTryAttempts.length)
				: 0
		},
		achievements: getAchievementDates(completedGames, attempts),
		recentGames: playedGames.slice(0, 4)
	};
}
