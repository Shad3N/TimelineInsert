import 'server-only';
import { cookies } from 'next/headers';

export const mockSessionCookie = 'timeline-insert-mock-session';

const mockUser = {
	displayName: 'Ada',
	stats: {
		played: 27,
		dayStreak: 6,
		bestStreak: 11,
		firstTryRate: 78
	},
	achievements: [
		{
			title: 'First steps',
			description: 'Finished your first puzzle.',
			earnedOn: '12 Nov'
		},
		{
			title: 'A week in time',
			description: 'Played seven days in a row.',
			earnedOn: '28 Nov'
		},
		{
			title: 'Sharp eye',
			description: 'Placed ten cards correctly on the first try.',
			earnedOn: '2 Dec'
		}
	],
	history: [
		{ date: '3 Dec', puzzle: 'Daily', moves: 9, mistakes: 1 },
		{ date: '2 Dec', puzzle: 'Daily', moves: 8, mistakes: 0 },
		{ date: '1 Dec', puzzle: 'Archive · 14 Nov', moves: 12, mistakes: 3 },
		{ date: '30 Nov', puzzle: 'Weekly · Civil War', moves: 15, mistakes: 2 }
	]
};

export type UserProfile = typeof mockUser;

export async function getUser(): Promise<UserProfile | null> {
	const sessionCookie = (await cookies()).get(mockSessionCookie)?.value;
	return sessionCookie === 'signed-out' ? null : mockUser;
}
