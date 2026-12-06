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
	achievements: {
		title: string;
		description: string;
		earnedOn: string;
	}[];
	recentGames: PlayedGame[];
};

const mockGamesEndDate = '2026-12-05';
const missedDays = new Set([6, 18, 23, 27, 30, 31]);

const playedGames: PlayedGame[] = Array.from(
	{ length: 33 },
	(_, daysAgo) => daysAgo
)
	.filter(daysAgo => !missedDays.has(daysAgo))
	.map(daysAgo => {
		const date = new Date(`${mockGamesEndDate}T12:00:00Z`);
		date.setUTCDate(date.getUTCDate() - daysAgo);
		return {
			date: date.toISOString().slice(0, 10),
			puzzle:
				daysAgo === 3
					? 'Weekly · Civil War'
					: daysAgo === 9
						? 'Archive · 14 Nov'
						: 'Daily',
			moves: 8 + ((daysAgo * 3) % 7),
			mistakes: (daysAgo * 7 + Math.floor(daysAgo / 3)) % 5
		};
	});

const profileData: ProfileData = {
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
	recentGames: playedGames.slice(0, 4)
};

const networkDelayMilliseconds = 300;

function simulateNetwork() {
	// oxlint-disable-next-line promise/avoid-new
	return new Promise<void>(resolve =>
		setTimeout(resolve, networkDelayMilliseconds)
	);
}

export async function getMockProfileData(): Promise<ProfileData> {
	await simulateNetwork();
	return profileData;
}

export async function getMockArchiveGames(): Promise<PlayedGame[]> {
	await simulateNetwork();
	return playedGames;
}
