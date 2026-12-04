import { Fragment } from 'react';

import { TimelineGap } from '@/components/game/timeline-gap';
import { InkRule } from '@/components/ornaments/ink-rule';
import { TimelineCard } from '@/components/timeline-card';
import type { Era } from '@/game/eras';
import type { PlacementOutcome } from '@/game/types';
import type { TimelineCardImage } from '@/types';

/** The placed cards in time order along a drawn ink line, with a gap before, between and after them. */
export function Timeline({
	era,
	entries,
	placements,
	isHoldingCard,
	getImageSource,
	onPlace
}: {
	era: Era | 'mixed';
	entries: React.ComponentProps<typeof TimelineCard>['card'][];
	placements: PlacementOutcome[];
	isHoldingCard: boolean;
	getImageSource: (image: TimelineCardImage) => string;
	onPlace: (gapIndex: number) => void;
}) {
	const gap = (gapIndex: number) => (
		<TimelineGap
			key={entries.length}
			gapIndex={gapIndex}
			isHoldingCard={isHoldingCard}
			onPlace={onPlace}
		/>
	);

	return (
		<div
			data-timeline-band
			className="overflow-x-auto [--card-width:clamp(5rem,12vw,8rem)]"
		>
			<ol className="relative flex w-max min-w-full items-center justify-center px-4 py-6">
				<li aria-hidden="true" className="absolute inset-x-0 top-1/2">
					<InkRule />
				</li>
				{entries.map((entry, index) => {
					const outcome = placements.find(({ cardId }) => cardId === entry.id);
					return (
						<Fragment key={entry.id}>
							{gap(index)}
							<li>
								<TimelineCard
									card={entry}
									era={era}
									variant="placed"
									imageSource={getImageSource(entry.image)}
									feedback={
										outcome && (outcome.type === 'correct' ? 'correct' : 'miss')
									}
								/>
							</li>
						</Fragment>
					);
				})}
				{gap(entries.length)}
			</ol>
		</div>
	);
}
