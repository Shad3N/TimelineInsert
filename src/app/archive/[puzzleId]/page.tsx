import type { Metadata } from 'next';
import { io } from 'next/cache';
import { notFound, redirect } from 'next/navigation';
import { Suspense } from 'react';
import { z } from 'zod';

import { GameLoading } from '@/app/game-page';
import { SignInPrompt } from '@/components/auth/sign-in-prompt';
import { LiveGame } from '@/components/game/live-game';
import { loadArchiveGame } from '@/game/game-server';
import type { UUID } from '@/types';

export const metadata: Metadata = {
	title: 'Archive puzzle',
	description: 'Play an earlier TimelineInsert puzzle from the archive.'
};

type ArchiveGamePageProps = { params: Promise<{ puzzleId: string }> };

const puzzlePageByKind = { daily: '/', weekly: '/weekly' } as const;

async function ArchiveGame({ params }: ArchiveGamePageProps) {
	await io();
	const { puzzleId } = await params;
	if (!z.uuid().safeParse(puzzleId).success) notFound();

	const result = await loadArchiveGame(puzzleId as UUID, new Date());
	switch (result.type) {
		case 'unavailable':
			notFound();
		case 'open':
			redirect(puzzlePageByKind[result.kind]);
		case 'account-required':
			return (
				<SignInPrompt returnTo={`/archive/${puzzleId}`} purpose="archive" />
			);
		case 'loaded':
			return (
				<LiveGame
					initialState={result.initialState}
					kind="archive"
					imageSourceById={result.imageSourceById}
				/>
			);
	}
}

/** A closed puzzle played from the archive; the game streams in once the server has answered. */
export default function ArchiveGamePage({ params }: ArchiveGamePageProps) {
	return (
		<Suspense fallback={<GameLoading screenName="archive puzzle" />}>
			<ArchiveGame params={params} />
		</Suspense>
	);
}
