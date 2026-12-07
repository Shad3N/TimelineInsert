'use client';

import {
	animate,
	type MotionStyle,
	motion,
	useMotionValue
} from 'motion/react';
import { useEffect, useState } from 'react';

import { Hand } from '@/components/game/board/hand';
import { PlayArea } from '@/components/game/board/play-area';
import { Timeline } from '@/components/game/board/timeline';
import { FinishFanfare } from '@/components/game/celebration/finish-fanfare';
import { FinishStamp } from '@/components/game/celebration/finish-stamp';
import { EndScreen } from '@/components/game/end-screen/end-screen';
import { GameSlips } from '@/components/game/game-slips';
import type { GameActions, GameKind, GameState } from '@/game/types';
import { useGame } from '@/game/use-game';
import type { TimelineCardImage } from '@/types';

import './game.css';

const shrinkTransition = {
	delay: 0.2,
	duration: 0.6,
	ease: [0.65, 0, 0.35, 1]
} as const;

/**
 * A game: puzzle and score slips on top, the timeline in the middle and the hand at the bottom.
 * Once the last card is placed the hand goes away and the board shrinks to the navbar's width and to the height of the timeline, then the seal is stamped and the end screen of the game `kind` appears below it while herald trumpets blow a fanfare alongside; a game that was already finished when loaded starts in that state.
 */
export function Game({
	initialState,
	kind = 'daily',
	actions,
	getImageSource
}: {
	initialState: GameState;
	kind?: GameKind;
	actions: GameActions;
	getImageSource: (image: TimelineCardImage) => string;
}) {
	const {
		state,
		settledPlacements,
		settledScoreBreakdown,
		undecidedCardCount,
		revealCard,
		placeCard,
		settleRejection,
		settlePlacement,
		isRejecting,
		isPending,
		rejectedCardId
	} = useGame(initialState, actions, getImageSource);
	const isFinished = state.finished && undecidedCardCount === 0;
	const [wasFinishedOnLoad] = useState(initialState.finished);
	const [isShrunk, setIsShrunk] = useState(wasFinishedOnLoad);
	const finishProgress = useMotionValue(wasFinishedOnLoad ? 1 : 0);

	useEffect(() => {
		if (!isFinished || isShrunk) return;
		const shrinking = animate(finishProgress, 1, {
			...shrinkTransition,
			onComplete: () => setIsShrunk(true)
		});
		return () => shrinking.stop();
	}, [isFinished, isShrunk, finishProgress]);

	return (
		<motion.div
			className="game compact:gap-4 flex flex-1 flex-col gap-8"
			style={
				{
					'--finish-progress': finishProgress,
					'--entry-count': state.timeline.length
				} as MotionStyle
			}
		>
			<GameSlips
				theme={state.theme}
				comparisonMode={state.comparisonMode}
				difficulty={state.difficulty}
				placements={settledPlacements}
				scoreBreakdown={settledScoreBreakdown}
				startedAt={state.startedAt}
				finishedAt={state.finishedAt}
				undecidedCardCount={undecidedCardCount}
				stamp={isShrunk && <FinishStamp isAnimated={!wasFinishedOnLoad} />}
			/>
			<PlayArea isHoldingCard={state.revealedCard !== null}>
				<Timeline
					era={state.era}
					entries={state.timeline}
					placements={state.placements}
					isHoldingCard={state.revealedCard !== null}
					blockedGapIndices={state.revealedCard ? state.blockedGapIndices : []}
					getImageSource={getImageSource}
					onPlace={placeCard}
					rejectedCardId={rejectedCardId}
					onRejectionSettled={settleRejection}
					onCorrectSettled={settlePlacement}
				/>
				{isShrunk && !wasFinishedOnLoad && <FinishFanfare />}
			</PlayArea>
			{isFinished ? (
				<EndScreen
					puzzleId={state.puzzleId}
					kind={kind}
					era={state.era}
					timeline={state.timeline}
					getImageSource={getImageSource}
					getEndScreenStats={actions.getEndScreenStats}
					isRevealed={isShrunk}
					isAnimated={!wasFinishedOnLoad}
				/>
			) : (
				<Hand
					era={state.era}
					handCount={state.handCount}
					revealedCard={state.revealedCard}
					isRevealBlocked={isRejecting || isPending}
					getImageSource={getImageSource}
					onReveal={revealCard}
					onPlace={placeCard}
				/>
			)}
		</motion.div>
	);
}
