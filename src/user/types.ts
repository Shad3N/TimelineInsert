import type { AchievementId } from '@/game/achievements';
import type { UUID } from '@/types';

export type PlayedGame = {
	date: string;
	puzzle: string;
	moves: number;
	mistakes: number;
};

/** A closed puzzle on one date of the archive calendar, with the player's result once they started it. */
export type ArchivePuzzle = {
	date: string;
	kind: 'daily' | 'weekly';
	puzzleId: UUID;
	puzzle: string;
	result: { moves: number; mistakes: number; isFinished: boolean } | null;
};

export type ProfileData = {
	stats: {
		played: number;
		dayStreak: number;
		bestStreak: number;
		firstTryRate: number;
	};
	achievements: { id: AchievementId; earnedOn: string }[];
	recentGames: PlayedGame[];
};
