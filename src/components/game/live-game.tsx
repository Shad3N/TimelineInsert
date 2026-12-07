'use client';

import { Game } from '@/components/game/game';
import * as gameActions from '@/game/game-actions';
import type { GameActions, GameKind, GameState } from '@/game/types';
import type { UUID } from '@/types';

/** A game played against the server: every call goes through the server actions. */
export function LiveGame({
	initialState,
	kind,
	imageSourceById
}: {
	initialState: GameState;
	kind: GameKind;
	imageSourceById: Record<UUID, string>;
}) {
	const actions: GameActions = gameActions;

	return (
		<Game
			initialState={initialState}
			kind={kind}
			actions={actions}
			getImageSource={({ id }) => imageSourceById[id]!}
		/>
	);
}
