import { useState } from 'react';

import { Hand } from '@/components/game/board/hand';
import {
	type HeldCardPhysics,
	physicsByEra
} from '@/components/game/board/held-card';
import type { Era } from '@/game/eras';
import {
	getMockImageSource,
	getUserGame,
	mockGameActions,
	mockPuzzleIdByEra
} from '@/game/mock-game';
import type { GameState } from '@/game/types';
import { useGame } from '@/game/use-game';

import preview from '../../../../.storybook/preview';

const dropBoxCount = 3;

/** A hand with dummy drop boxes, so releasing the held card over one can be tried. */
function HandPlayground({
	initialState,
	physics
}: {
	initialState: GameState;
	physics: Partial<HeldCardPhysics>;
}) {
	const { state, revealCard, placeCard } = useGame(
		initialState,
		mockGameActions,
		image => getMockImageSource(image)!
	);
	const [droppedGapIndex, setDroppedGapIndex] = useState<number>();

	return (
		<div className="flex min-h-screen flex-col items-center gap-4 p-4">
			<div className="flex gap-4">
				{Array.from({ length: dropBoxCount }, (_, gapIndex) => (
					<div
						key={gapIndex}
						data-gap-index={gapIndex}
						className="border-ink grid h-24 w-20 place-items-center border-2 border-dashed sm:h-32 sm:w-32"
					>
						Gap {gapIndex}
					</div>
				))}
			</div>
			<p>Dropped on gap: {droppedGapIndex ?? 'none'}</p>
			<Hand
				era={state.era}
				handCount={state.handCount}
				revealedCard={state.revealedCard}
				physics={physics}
				getImageSource={image => getMockImageSource(image)!}
				onReveal={revealCard}
				onPlace={(gapIndex, landed) => {
					console.log('Dropped on gap', gapIndex);
					setDroppedGapIndex(gapIndex);
					placeCard(gapIndex, landed);
				}}
			/>
		</div>
	);
}

const rangeControl = (min: number, max: number, step: number) => ({
	control: { type: 'range' as const, min, max, step }
});

const meta = preview.meta({
	parameters: { layout: 'fullscreen' },
	args: physicsByEra.medieval,
	argTypes: {
		gain: rangeControl(0, 0.3, 0.005),
		stiffness: rangeControl(1, 600, 1),
		damping: rangeControl(0.5, 60, 0.5),
		maxDegrees: rangeControl(0, 720, 5),
		liftScale: rangeControl(1, 1.4, 0.01)
	},
	render: (physics, { loaded }) => (
		<HandPlayground
			initialState={loaded['initialState'] as GameState}
			physics={physics}
		/>
	)
});

/** Loads the mock game of an era; 'mixed' reuses a medieval puzzle under the mixed skin. */
function loadGame(era: Era | 'mixed') {
	return async () => ({
		initialState: {
			...(await getUserGame(
				mockPuzzleIdByEra[era === 'mixed' ? 'medieval' : era]
			)),
			era
		}
	});
}

export const Ancient = meta.story({
	args: physicsByEra['ancient'],
	loaders: [loadGame('ancient')]
});

export const Medieval = meta.story({
	args: physicsByEra['medieval'],
	loaders: [loadGame('medieval')]
});

export const Contemporary = meta.story({
	args: physicsByEra.contemporary,
	loaders: [loadGame('contemporary')]
});

export const Mixed = meta.story({
	args: physicsByEra['mixed'],
	loaders: [loadGame('mixed')]
});
