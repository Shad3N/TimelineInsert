'use client';

import { motion } from 'motion/react';
import type { ComponentProps, ReactNode } from 'react';

import { AchievementDialog } from '@/components/game/achievement-dialog';
import { CardDifficulty } from '@/components/game/end-screen/card-difficulty';
import { Comparison } from '@/components/game/end-screen/comparison';
import { NextPuzzle } from '@/components/game/end-screen/next-puzzle';
import { OwnStats } from '@/components/game/end-screen/own-stats';
import { HatchSpinner } from '@/components/loading-spinner';
import { PaperCard } from '@/components/surfaces/paper-card';
import type { Era } from '@/game/eras';
import type { GameActions, GameKind } from '@/game/types';
import { useEndScreenStats } from '@/game/use-end-screen-stats';
import type { TimelineCardImage, UUID } from '@/types';

const revealVariants = {
	hidden: { opacity: 0, y: 24 },
	shown: { opacity: 1, y: 0 }
};

function Reveal({ children }: { children: ReactNode }) {
	return (
		<motion.div
			variants={revealVariants}
			transition={{ type: 'spring', stiffness: 160, damping: 22 }}
		>
			{children}
		</motion.div>
	);
}

/** What follows a finished game: the player's own stats, how they compare with the other players of the puzzle, the trickiest card and the wait for the next puzzle. The sections enter one after another once `isRevealed` is set; without `isAnimated` they are shown at once. */
export function EndScreen({
	puzzleId,
	kind,
	era,
	timeline,
	getImageSource,
	getEndScreenStats,
	isRevealed,
	isAnimated
}: {
	puzzleId: UUID;
	kind: GameKind;
	era: Era | 'mixed';
	timeline: ComponentProps<typeof CardDifficulty>['timeline'];
	getImageSource: (image: TimelineCardImage) => string;
	getEndScreenStats: GameActions['getEndScreenStats'];
	isRevealed: boolean;
	isAnimated: boolean;
}) {
	const stats = useEndScreenStats(puzzleId, getEndScreenStats);
	if (!stats)
		return (
			isRevealed && (
				<div className="mx-auto w-full max-w-2xl">
					<HatchSpinner shape="rectangle" screenName="results" />
				</div>
			)
		);
	const { own, streak, earnedAchievementIds, players } = stats;
	const trickiestCard = players.cards.reduce((trickiest, card) =>
		card.firstTryPercent < trickiest.firstTryPercent ? card : trickiest
	);
	return (
		<motion.div
			initial={isAnimated ? 'hidden' : false}
			animate={isRevealed ? 'shown' : 'hidden'}
			transition={{ staggerChildren: 0.18 }}
			className="flex flex-col gap-8"
		>
			{isAnimated && (
				<AchievementDialog
					achievementIds={earnedAchievementIds}
					isOpen={isRevealed}
				/>
			)}
			<Reveal>
				<OwnStats own={own} streak={streak} showsStreak={kind === 'daily'} />
			</Reveal>
			<Reveal>
				<Comparison own={own} players={players} kind={kind} />
			</Reveal>
			<Reveal>
				<CardDifficulty
					cards={players.cards}
					timeline={timeline}
					era={era}
					getImageSource={getImageSource}
					triesByCardId={own.triesByCardId}
				/>
			</Reveal>
			<Reveal>
				<div className="grid gap-8 md:grid-cols-2">
					<PaperCard>
						<h2 className="font-display text-2xl">Did you know?</h2>
						<p className="mt-2 font-sans">
							Only {trickiestCard.firstTryPercent} % of players placed “
							{timeline.find(({ id }) => id === trickiestCard.cardId)?.title}”
							right at the first try.
						</p>
					</PaperCard>
					{kind !== 'archive' && <NextPuzzle kind={kind} />}
				</div>
			</Reveal>
		</motion.div>
	);
}
