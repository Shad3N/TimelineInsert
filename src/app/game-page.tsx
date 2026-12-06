import { Suspense } from 'react';

import { GameSkeleton } from '@/components/game/game-skeleton';
import { LiveGame } from '@/components/game/live-game';
import { loadGame } from '@/game/game-server';
import { getMockImageSources } from '@/game/mock-game';

async function LoadedGame({ kind }: { kind: 'daily' | 'weekly' }) {
	const initialState = await loadGame(kind);
	return (
		<LiveGame
			initialState={initialState}
			kind={kind}
			// TODO(backend): Replace with the real image delivery of the cards.
			imageSourceById={getMockImageSources()}
		/>
	);
}

/** The page of the daily or the weekly game; the game streams in once the server has answered. */
export function GamePage({ kind }: { kind: 'daily' | 'weekly' }) {
	return (
		<Suspense fallback={<GameSkeleton />}>
			<LoadedGame kind={kind} />
		</Suspense>
	);
}
