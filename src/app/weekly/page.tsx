import type { Metadata } from 'next';

import { GamePage } from '@/app/game-page';

export const metadata: Metadata = {
	title: 'Weekly challenge',
	description: 'A longer themed timeline puzzle, new every week.'
};

export default function WeeklyPage() {
	return <GamePage kind="weekly" />;
}
