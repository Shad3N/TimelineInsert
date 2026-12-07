import type { AchievementId } from '@/game/achievements';

export type PlayedGame = {
	date: string;
	puzzle: string;
	moves: number;
	mistakes: number;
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
