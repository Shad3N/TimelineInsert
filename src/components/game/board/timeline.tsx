import { Fragment, useState } from 'react';

import { PlacedEntry } from '@/components/game/board/placed-entry';
import { TimelineGap } from '@/components/game/board/timeline-gap';
import { InkRule } from '@/components/ornaments/strokes/ink-rule';
import type { TimelineCard } from '@/components/timeline-card';
import type { Era } from '@/game/eras';
import type { PlacementOutcome } from '@/game/types';
import type { TimelineCardImage, UUID } from '@/types';

/** The placed cards in time order along a drawn ink line, with a gap before, between and after them. */
export function Timeline({
	era,
	entries,
	placements,
	isHoldingCard,
	blockedGapIndices,
	getImageSource,
	onPlace,
	rejectedCardId,
	onRejectionSettled,
	onCorrectSettled
}: {
	era: Era | 'mixed';
	entries: React.ComponentProps<typeof TimelineCard>['card'][];
	placements: PlacementOutcome[];
	isHoldingCard: boolean;
	/** Gaps the held card failed in; they refuse it and carry red marks. */
	blockedGapIndices: number[];
	getImageSource: (image: TimelineCardImage) => string;
	onPlace: (gapIndex: number) => void;
	/** The card whose wrong placement is being shown; a card placed again after a mistake counts as pending, not as rejected. */
	rejectedCardId: UUID | undefined;
	/** Called once a rejected card has left the timeline and its slot has closed. */
	onRejectionSettled: () => void;
	/** Called once the drawing of a correctly placed card has faded. */
	onCorrectSettled: () => void;
}) {
	// A gap is identified by the entry after it, so it stays recognisable when a card is inserted.
	const gapKey = (gapIndex: number) => entries[gapIndex]?.id ?? 'end';
	const blockedGapKeys = blockedGapIndices.map(gapKey);
	const [shownGapKeys, setShownGapKeys] = useState(blockedGapKeys);
	const [fadingGapKeys, setFadingGapKeys] = useState<string[]>([]);
	if (shownGapKeys.join() !== blockedGapKeys.join()) {
		setShownGapKeys(blockedGapKeys);
		setFadingGapKeys(blockedGapKeys.length ? [] : shownGapKeys);
	}

	const gap = (gapIndex: number) => (
		<TimelineGap
			key={entries.length}
			gapIndex={gapIndex}
			isHoldingCard={isHoldingCard}
			isBlocked={blockedGapKeys.includes(gapKey(gapIndex))}
			isFading={fadingGapKeys.includes(gapKey(gapIndex))}
			onPlace={onPlace}
		/>
	);

	return (
		<div
			data-timeline-band
			data-era={era}
			className="overflow-x-auto [--card-width:var(--unit,clamp(5rem,12vw,8rem))] [--slot-margin:calc(var(--card-width)*0.08)]"
		>
			<ol
				className="relative flex w-max min-w-full items-center justify-center px-[calc(var(--card-width)*0.12)] pt-[calc(var(--card-width)*0.06)] pb-[calc(var(--card-width)*0.25)]"
				onAnimationEnd={event => {
					if (event.animationName === 'gap-marks-fade') setFadingGapKeys([]);
				}}
			>
				<li aria-hidden="true" className="absolute inset-x-0 top-1/2">
					<InkRule />
				</li>
				{entries.map((entry, index) => {
					const outcome = placements.findLast(
						({ cardId }) => cardId === entry.id
					);
					const status = !outcome
						? entry.date
							? 'anchor'
							: 'pending'
						: outcome.type === 'correct'
							? 'correct'
							: entry.id === rejectedCardId
								? 'rejected'
								: 'pending';
					return (
						<Fragment key={entry.id}>
							{gap(index)}
							<PlacedEntry
								card={entry}
								era={era}
								status={status}
								date={
									entry.date ??
									(outcome?.type === 'correct' ? outcome.date : undefined)
								}
								imageSource={getImageSource(entry.image)}
								onRejectionSettled={onRejectionSettled}
								onCorrectSettled={onCorrectSettled}
							/>
						</Fragment>
					);
				})}
				{gap(entries.length)}
			</ol>
		</div>
	);
}
