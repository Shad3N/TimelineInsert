import { type ReactNode, useState } from 'react';

import { PlacedEntry } from '@/components/game/board/placed-entry';
import { TimelineCard } from '@/components/timeline-card';
import {
	getMockImageSource,
	getUserGame,
	mockPuzzleIdByEra
} from '@/game/mock-game';
import type { TimelineEntry } from '@/game/types';

import preview from '../../../../.storybook/preview';

type Verdict = 'pending' | 'correct' | 'rejected';

const meta = preview.meta({
	title: 'Prototypes/Verdict feedback',
	parameters: { layout: 'padded' }
});

const simpleEntryStyle = `
.simple-entry {
	padding: var(--slot-margin);
	border: 2px solid transparent;
	border-radius: calc(var(--card-radius, 2px) + var(--slot-margin));

	&[data-status='pending'] {
		animation: simple-entry-wait 0.5s ease-in-out infinite alternate;
	}

	&[data-status='correct'] {
		animation: simple-entry-flash 0.8s ease-out;
		--flash-colour: var(--color-correct);
	}

	&[data-status='rejected'] {
		animation: simple-entry-flash 0.5s ease-out;
		--flash-colour: var(--color-wrong);
	}
}

@keyframes simple-entry-wait {
	from { border-color: var(--color-trace); }
	to { border-color: transparent; }
}

@keyframes simple-entry-flash {
	from { border-color: var(--flash-colour); }
	to { border-color: transparent; }
}
`;

/** The simple verdict feedback: a pulsing outline while the verdict is open, then a colour flash; a rejected card is handed back once the flash ends. */
function SimplePlacedEntry({
	card,
	status,
	onReturned
}: {
	card: TimelineEntry;
	status: Verdict;
	onReturned: () => void;
}) {
	return (
		<>
			<style>{simpleEntryStyle}</style>
			<div
				className="simple-entry"
				data-status={status}
				onAnimationEnd={() => status === 'rejected' && onReturned()}
			>
				<TimelineCard
					card={{ ...card, date: status === 'pending' ? undefined : card.date }}
					era="medieval"
					variant="placed"
					imageSource={getMockImageSource(card.image)!}
				/>
			</div>
		</>
	);
}

/** A column with a slot, a hand and the buttons that stand in for the server's verdict. */
function VerdictColumn({
	title,
	children
}: {
	title: string;
	children: (verdict: Verdict, returnToHand: () => void) => ReactNode;
}) {
	const [verdict, setVerdict] = useState<Verdict>('pending');
	const [isInHand, setIsInHand] = useState(false);
	const reset = () => {
		setVerdict('pending');
		setIsInHand(false);
	};

	return (
		<section className="flex flex-1 flex-col items-center gap-4">
			<h2 className="font-display text-xl">{title}</h2>
			<div className="flex gap-2">
				<button
					type="button"
					className="border-ink border px-2"
					onClick={() => setVerdict('correct')}
				>
					resolve correct
				</button>
				<button
					type="button"
					className="border-ink border px-2"
					onClick={() => setVerdict('rejected')}
				>
					resolve wrong
				</button>
				<button
					type="button"
					className="border-ink border px-2"
					onClick={reset}
				>
					reset
				</button>
			</div>
			<ol className="flex min-h-64 items-center [--card-width:8rem] [--slot-margin:calc(var(--card-width)*0.08)]">
				{!isInHand && children(verdict, () => setIsInHand(true))}
			</ol>
			<p data-held-slot>
				{isInHand
					? 'The card is back in the hand.'
					: 'The card is on the timeline.'}
			</p>
		</section>
	);
}

export const CurrentVersusSimple = meta.story({
	loaders: [
		async () => ({
			card: (await getUserGame(mockPuzzleIdByEra.medieval)).timeline[0]!
		})
	],
	render: (_args, { loaded }) => {
		const card = loaded['card'] as TimelineEntry;
		return (
			<div className="flex flex-col gap-8 lg:flex-row">
				<VerdictColumn title="Current: pen trace and flying card">
					{(verdict, returnToHand) => (
						<PlacedEntry
							card={card}
							era="medieval"
							status={verdict}
							date={verdict === 'pending' ? undefined : card.date}
							imageSource={getMockImageSource(card.image)!}
							onRejectionSettled={returnToHand}
							onCorrectSettled={() => undefined}
						/>
					)}
				</VerdictColumn>
				<VerdictColumn title="Simple: colour flash and return">
					{(verdict, returnToHand) => (
						<SimplePlacedEntry
							card={card}
							status={verdict}
							onReturned={returnToHand}
						/>
					)}
				</VerdictColumn>
			</div>
		);
	}
});
