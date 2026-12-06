'use client';

import { useEffect, useMemo, useState } from 'react';

import { Game } from '@/components/game/game';
import { openCookieDialog, useCookieAnswer } from '@/game/cookie-consent';
import * as gameActions from '@/game/game-actions';
import type { GameActions, GameKind, GameState } from '@/game/types';
import type { UUID } from '@/types';

/** A game played against the server: every call goes through the server actions. Without an accepted cookie the calls carry an id that is new on every page load, so a reload starts the game over. */
export function LiveGame({
	initialState,
	kind,
	imageSourceById
}: {
	initialState: GameState;
	kind: GameKind;
	imageSourceById: Record<UUID, string>;
}) {
	const cookieAnswer = useCookieAnswer();
	const [pageLoadId] = useState(() => crypto.randomUUID());
	const cookielessSessionId =
		cookieAnswer === 'accepted' ? undefined : pageLoadId;
	const actions = useMemo<GameActions>(
		() => ({
			revealCard: puzzleId =>
				gameActions.revealCard(puzzleId, cookielessSessionId),
			previewNextCard: puzzleId =>
				gameActions.previewNextCard(puzzleId, cookielessSessionId),
			placeCard: (puzzleId, cardId, gapIndex) =>
				gameActions.placeCard(puzzleId, cardId, gapIndex, cookielessSessionId),
			getEndScreenStats: puzzleId =>
				gameActions.getEndScreenStats(puzzleId, cookielessSessionId)
		}),
		[cookielessSessionId]
	);

	useEffect(() => {
		if (cookieAnswer === null) openCookieDialog();
	}, [cookieAnswer]);

	return (
		<Game
			initialState={initialState}
			kind={kind}
			actions={actions}
			getImageSource={({ id }) => imageSourceById[id]!}
		/>
	);
}
