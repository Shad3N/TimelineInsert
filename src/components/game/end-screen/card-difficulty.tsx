'use client';

import * as motion from 'motion/react-client';
import {
	type ComponentProps,
	type CSSProperties,
	useId,
	useState
} from 'react';

import { ChartMarker } from '@/components/game/end-screen/chart-marker';
import { InkHistogram } from '@/components/ornaments/charts/ink-histogram';
import { PaperCard } from '@/components/surfaces/paper-card';
import { TimelineCard } from '@/components/timeline-card';
import type { Era } from '@/game/eras';
import type {
	CardDifficulty as CardDifficultyStats,
	EndScreenStats
} from '@/game/types';
import type { TimelineCardImage } from '@/types';

type PickerEntry = ComponentProps<typeof TimelineCard>['card'];

const tryBucketLabels = ['1', '2', '3', '4', '5+'];

/** How many players needed each number of tries to place a card, with the player's own number marked. */
function TryChart({
	tryCounts,
	ownTries
}: {
	tryCounts: number[];
	ownTries: number;
}) {
	const total = tryCounts.reduce((sum, count) => sum + count, 0);
	const percents = tryCounts.map(count => Math.round((100 * count) / total));
	const ownIndex = Math.min(ownTries, tryBucketLabels.length) - 1;
	return (
		<figure>
			<InkHistogram
				counts={tryCounts}
				highlightedIndex={ownIndex}
				className="h-32 w-full"
			/>
			<div
				aria-hidden="true"
				className="text-ink-muted mt-1 grid grid-cols-5 text-center font-sans text-sm [font-variant-numeric:lining-nums_tabular-nums]"
			>
				{tryBucketLabels.map((label, index) => (
					<span key={label}>
						{label}
						<br />
						{percents[index]} %
					</span>
				))}
			</div>
			<div aria-hidden="true" className="relative h-10">
				<ChartMarker
					position={(ownIndex + 0.5) / tryBucketLabels.length}
					label="You"
					className="text-accent"
				/>
			</div>
			<figcaption className="sr-only">
				Players by number of tries:{' '}
				{tryBucketLabels
					.map((label, index) => `${label}: ${percents[index]} %`)
					.join(', ')}
				. You needed {ownTries}.
			</figcaption>
		</figure>
	);
}

/** A card of the picker at a small size; the card's own controls stay out of reach so that the surrounding label selects it. */
function PickerCard({
	card,
	era,
	getImageSource,
	number,
	isSelected,
	groupName,
	onSelect
}: {
	card: PickerEntry;
	era: Era | 'mixed';
	getImageSource: (image: TimelineCardImage) => string;
	number: number;
	isSelected: boolean;
	groupName: string;
	onSelect: () => void;
}) {
	return (
		<label className="group relative flex shrink-0 cursor-pointer flex-col items-center gap-2">
			<input
				type="radio"
				name={groupName}
				className="sr-only"
				checked={isSelected}
				onChange={onSelect}
			/>
			<span className="sr-only">
				{number}. {card.title}
			</span>
			<div
				inert
				aria-hidden="true"
				className={`group-has-[:checked]:[&_.timeline-card]:outline-accent group-has-[:focus-visible]:[&_.timeline-card]:outline-ink pointer-events-none transition-opacity [&_.timeline-card]:outline-2 [&_.timeline-card]:outline-offset-2 [&_.timeline-card]:outline-transparent ${isSelected ? '' : 'opacity-60'}`}
				style={{ '--card-width': '5.5rem' } as CSSProperties}
			>
				<TimelineCard
					card={card}
					era={era}
					variant="placed"
					imageSource={getImageSource(card.image)}
				/>
			</div>
			<span
				aria-hidden="true"
				className="text-ink-muted font-sans text-sm [font-variant-numeric:lining-nums_tabular-nums]"
			>
				{number}
			</span>
		</label>
	);
}

/** A picker of the puzzle's cards in the order they were dealt; the chosen card shows how many tries players needed to place it, starting with the trickiest. */
export function CardDifficulty({
	cards,
	timeline,
	era,
	getImageSource,
	triesByCardId
}: {
	cards: CardDifficultyStats[];
	timeline: PickerEntry[];
	era: Era | 'mixed';
	getImageSource: (image: TimelineCardImage) => string;
	triesByCardId: EndScreenStats['own']['triesByCardId'];
}) {
	const groupName = useId();
	const trickiest = cards.reduce((current, card) =>
		card.firstTryPercent < current.firstTryPercent ? card : current
	);
	const [selectedId, setSelectedId] = useState(trickiest.cardId);
	const selected = cards.find(({ cardId }) => cardId === selectedId)!;
	const selectedCard = timeline.find(({ id }) => id === selectedId)!;
	const ownTries = triesByCardId[selectedId]!;
	return (
		<PaperCard>
			<h2 className="font-display text-2xl">Cards</h2>
			<div
				role="radiogroup"
				aria-label="Cards in the order they were dealt"
				className="-mx-6 mt-4 flex gap-4 overflow-x-auto px-6 py-2 md:mx-0 md:flex-wrap md:overflow-visible md:px-0"
			>
				{cards.map(({ cardId }, index) => (
					<PickerCard
						key={cardId}
						card={timeline.find(({ id }) => id === cardId)!}
						era={era}
						getImageSource={getImageSource}
						number={index + 1}
						isSelected={cardId === selectedId}
						groupName={groupName}
						onSelect={() => setSelectedId(cardId)}
					/>
				))}
			</div>
			<div className="@container mt-6 flex gap-8">
				<div aria-live="polite" className="flex w-full max-w-md flex-col gap-3">
					<h3 className="font-display text-xl">
						{selectedCard.title}
						{selected === trickiest && (
							<span className="text-accent ml-2 text-sm">Trickiest</span>
						)}
					</h3>
					<p className="font-sans">
						{selected.firstTryPercent} % of players placed it right at the first
						try.{' '}
						{ownTries === 1 ? 'You did too.' : `You needed ${ownTries} tries.`}
					</p>
					<TryChart tryCounts={selected.tryCounts} ownTries={ownTries} />
				</div>
				<div
					inert
					aria-hidden="true"
					className="relative hidden flex-1 @3xl:block"
				>
					<motion.div
						key={selectedId}
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						className="absolute -top-2 bottom-6 left-1/2 aspect-[5/7] -translate-x-1/2"
					>
						<TimelineCard
							card={selectedCard}
							era={era}
							variant="placed"
							imageSource={getImageSource(selectedCard.image)}
						/>
					</motion.div>
				</div>
			</div>
		</PaperCard>
	);
}
