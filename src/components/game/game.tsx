'use client';

import { Hand } from '@/components/game/hand';
import { Timeline } from '@/components/game/timeline';
import { PaperCard } from '@/components/paper-card';
import type { GameState } from '@/game/types';
import { useGame } from '@/game/use-game';
import type { TimelineCardImage } from '@/types';

/** A game in progress: puzzle and score slips on top, the timeline in the middle and the hand at the bottom. */
export function Game({
	initialState,
	getImageSource
}: {
	initialState: GameState;
	getImageSource: (image: TimelineCardImage) => string;
}) {
	const { state, revealCard, placeCard } = useGame(initialState);
	const mistakeCount = state.placements.filter(
		({ type }) => type === 'incorrect'
	).length;
	const cardCount =
		state.placements.length + state.handCount + (state.revealedCard ? 1 : 0);

	return (
		<div className="flex flex-col gap-8 pb-[calc(clamp(6.5rem,18vw,13rem)*0.9)]">
			<div className="grid grid-cols-2 gap-3 sm:gap-6">
				<PaperCard>
					<h1 className="font-display flex items-center gap-2 text-xl sm:text-3xl">
						<span className="icon-[streamline-freehand--book-bookmark] size-6 shrink-0 sm:size-8" />
						{state.theme.label}
					</h1>
					<p className="text-ink-muted mt-1 flex items-center gap-2 text-sm">
						<span className="icon-[streamline-freehand--calendar-date] size-4 shrink-0" />
						Dates compared by {state.yearOnly ? 'year' : 'full date'}
					</p>
				</PaperCard>
				<PaperCard>
					<dl className="font-display grid gap-1 sm:grid-cols-2 sm:gap-6">
						<div>
							<dt className="text-ink-muted flex items-center gap-1 text-sm">
								<span className="icon-[streamline-freehand--card-game-card-spade] size-4" />
								Placed
							</dt>
							<dd className="text-xl sm:text-3xl">
								{state.placements.length} / {cardCount}
							</dd>
						</div>
						<div>
							<dt className="text-ink-muted flex items-center gap-1 text-sm">
								<span className="icon-[streamline-freehand--alerts-warning-triangle] size-4" />
								Mistakes
							</dt>
							<dd className="text-xl sm:text-3xl">{mistakeCount}</dd>
						</div>
					</dl>
				</PaperCard>
			</div>
			<Timeline
				era={state.era}
				entries={state.timeline}
				placements={state.placements}
				isHoldingCard={state.revealedCard !== null}
				getImageSource={getImageSource}
				onPlace={placeCard}
			/>
			<Hand
				era={state.era}
				handCount={state.handCount}
				revealedCard={state.revealedCard}
				getImageSource={getImageSource}
				onReveal={revealCard}
				onPlace={placeCard}
			/>
		</div>
	);
}
