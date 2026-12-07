'use client';

import { motion } from 'motion/react';
import {
	type CSSProperties,
	type PointerEvent as ReactPointerEvent,
	useRef,
	useState
} from 'react';

import {
	HeldCard,
	type HeldCardHandle,
	type HeldCardPhysics
} from '@/components/game/board/held-card';
import { TimelineCardBack } from '@/components/timeline-card';
import type { Era } from '@/game/eras';
import type { HandCard } from '@/game/types';
import type { TimelineCardImage } from '@/types';

const maxVisibleBacks = 8;

/** The face-down cards fanned along an arc at the bottom centre, and the card flipped out of them. */
export function Hand({
	era,
	handCount,
	revealedCard,
	isRevealBlocked = false,
	getImageSource,
	physics,
	onReveal,
	onPlace
}: {
	era: Era | 'mixed';
	handCount: number;
	/** 'pending' while the card is flipped but its face has not arrived. */
	revealedCard: HandCard | 'pending' | null;
	/** Stops the face-down cards from being revealed. */
	isRevealBlocked?: boolean;
	/** Overrides the era's default handling of the held card. */
	physics?: Partial<HeldCardPhysics>;
	/** Resolves the URL a card image is shown from. */
	getImageSource: (image: TimelineCardImage) => string;
	onReveal: () => void;
	onPlace: (gapIndex: number, landed?: PromiseLike<unknown>) => void;
}) {
	const heldCardHandle = useRef<HeldCardHandle>(null);
	const [grabbedIndex, setGrabbedIndex] = useState<number>();
	// The grabbed back keeps its slot in the fan while the card is held.
	const slotCount = Math.min(
		handCount + (revealedCard === null ? 0 : 1),
		maxVisibleBacks
	);
	const faceArrived = typeof revealedCard === 'object' && revealedCard !== null;

	function grabBack(
		index: number,
		fanCard: HTMLElement,
		pointer?: PointerEvent | ReactPointerEvent
	) {
		if (revealedCard !== null || isRevealBlocked) return;
		setGrabbedIndex(index);
		onReveal();
		heldCardHandle.current?.grab(fanCard, pointer);
	}

	return (
		<div className="pointer-events-none fixed inset-x-0 bottom-0 flex justify-center [--card-width:var(--hand-card-width,6rem)] [--fan-radius:calc(var(--card-width)*3.2)] [--fan-step:6deg]">
			<div
				data-hand-slot
				className="relative aspect-[5/7] w-(--card-width) translate-y-[calc(var(--card-width)*0.7)]"
			>
				{slotCount === 0 && (
					<motion.div
						aria-hidden="true"
						className="border-rule absolute inset-0 rounded-lg border-2 border-dashed"
						initial={{ opacity: 0 }}
						animate={{ opacity: 0.6 }}
					/>
				)}
				{Array.from({ length: slotCount }, (_, index) => (
					<button
						key={index}
						type="button"
						aria-label="Reveal the next card"
						disabled={revealedCard !== null || isRevealBlocked}
						onPointerDown={event => grabBack(index, event.currentTarget, event)}
						onClick={event =>
							event.detail === 0 && grabBack(index, event.currentTarget)
						}
						className={`pointer-events-auto absolute inset-0 cursor-grab touch-none transition-[translate] duration-200 enabled:hover:-translate-y-3 disabled:cursor-default ${revealedCard !== null && index === grabbedIndex ? 'invisible' : ''}`}
						style={
							{
								'--angle': `calc(var(--fan-step) * ${index - (slotCount - 1) / 2})`,
								'transform':
									'translate(calc(var(--fan-radius) * sin(var(--angle))), calc(var(--fan-radius) * (1 - cos(var(--angle))))) rotate(var(--angle))'
							} as CSSProperties
						}
					>
						<TimelineCardBack
							cardId={`${index}-back-hand-card-slot`}
							era={era}
						/>
					</button>
				))}
				<HeldCard
					ref={heldCardHandle}
					era={era}
					revealedCard={revealedCard}
					imageSource={
						faceArrived ? getImageSource(revealedCard.image) : undefined
					}
					physics={physics}
					onPlace={onPlace}
				/>
			</div>
		</div>
	);
}
