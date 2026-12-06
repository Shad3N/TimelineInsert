import { Suspense } from 'react';

import { LiveGame } from '@/components/game/live-game';
import { HatchSpinner } from '@/components/loading-spinner';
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
		<Suspense
			fallback={
				<div className="flex flex-1 items-center justify-center">
					<div className="w-full max-w-2xl">
						<HatchSpinner shape="rectangle" screenName={`${kind} puzzle`} />
					</div>
				</div>
			}
		>
			<LoadedGame kind={kind} />
		</Suspense>
	);
}
