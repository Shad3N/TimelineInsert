import { io } from 'next/cache';
import { Suspense } from 'react';

import { LiveGame } from '@/components/game/live-game';
import { HatchSpinner } from '@/components/loading-spinner';
import { NoActivePuzzleError } from '@/game/errors';
import { loadGame } from '@/game/game-server';

function NoPuzzleAvailable({ kind }: { kind: 'daily' | 'weekly' }) {
	const puzzleName = kind === 'daily' ? 'daily puzzle' : 'weekly challenge';

	return (
		<section
			aria-labelledby="no-puzzle-title"
			className="slip-surface mx-auto flex w-full max-w-2xl flex-col items-center gap-3 px-6 py-10 text-center"
		>
			<span
				aria-hidden="true"
				className="icon-[streamline-freehand--calendar-date] text-accent size-10"
			/>
			<h1 id="no-puzzle-title" className="font-display text-3xl leading-tight">
				No {puzzleName} is available
			</h1>
			<p className="text-ink-muted">
				There isn't a published {puzzleName} right now. Please check back soon.
			</p>
		</section>
	);
}

async function loadGameOrNull(kind: 'daily' | 'weekly') {
	await io();
	const now = new Date();
	try {
		return await loadGame(kind, now);
	} catch (error) {
		if (!(error instanceof NoActivePuzzleError)) throw error;
		return null;
	}
}

async function LoadedGame({ kind }: { kind: 'daily' | 'weekly' }) {
	const game = await loadGameOrNull(kind);
	if (!game) return <NoPuzzleAvailable kind={kind} />;

	return (
		<LiveGame
			initialState={game.initialState}
			kind={kind}
			imageSourceById={game.imageSourceById}
		/>
	);
}

/** The spinner a game page shows while its game loads. */
export function GameLoading({ screenName }: { screenName: string }) {
	return (
		<div className="flex flex-1 items-center justify-center">
			<div className="w-full max-w-2xl">
				<HatchSpinner shape="rectangle" screenName={screenName} />
			</div>
		</div>
	);
}

/** The page of the daily or the weekly game; the game streams in once the server has answered. */
export function GamePage({ kind }: { kind: 'daily' | 'weekly' }) {
	return (
		<Suspense fallback={<GameLoading screenName={`${kind} puzzle`} />}>
			<LoadedGame kind={kind} />
		</Suspense>
	);
}
