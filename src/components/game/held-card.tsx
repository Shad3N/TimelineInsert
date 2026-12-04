'use client';

import {
	animate,
	motion,
	type MotionStyle,
	useDragControls,
	useMotionValue,
	useSpring,
	useMotionTemplate,
	useTransform,
	useVelocity
} from 'motion/react';
import {
	type PointerEvent as ReactPointerEvent,
	type Ref,
	useEffect,
	useImperativeHandle,
	useEffectEvent,
	useRef,
	useState
} from 'react';

import {
	TimelineCard,
	TimelineCardBack,
	TimelineCardShadow
} from '@/components/timeline-card';
import type { Era } from '@/game/eras';
import type { HandCard } from '@/game/types';

const liftedShadow = '0 18px 12px rgb(0 0 0 / 0.35)';
const homeSpring = { type: 'spring', stiffness: 220, damping: 24 } as const;

export type HeldCardPhysics = {
	/** Degrees of swing per unit of drag speed times lever arm. */
	gain: number;
	/** How strongly the card is pulled back to upright. */
	stiffness: number;
	/** How quickly the swing dies out. */
	damping: number;
	maxDegrees: number;
	/** Scale the card grows to while it is dragged. */
	liftScale: number;
};

const parchmentSwing = {
	gain: 0.05,
	stiffness: 60,
	damping: 9,
	maxDegrees: 90,
	liftScale: 1.08
};
const paperSwing = {
	gain: 0.1,
	stiffness: 50,
	damping: 14.5,
	maxDegrees: 360,
	liftScale: 1.08
};
const plasticSwing = {
	gain: 0.07,
	stiffness: 80,
	damping: 18,
	maxDegrees: 360,
	liftScale: 1.08
};

/** How a card handles in the hand, by the material of its era. */
export const physicsByEra: Record<Era | 'mixed', HeldCardPhysics> = {
	'ancient': {
		gain: 0.005,
		stiffness: 400,
		damping: 40,
		maxDegrees: 4,
		liftScale: 1.03
	},
	'medieval': parchmentSwing,
	'mixed': parchmentSwing,
	'early-modern': paperSwing,
	'modern': paperSwing,
	'contemporary': plasticSwing
};

type PointerSource = PointerEvent | ReactPointerEvent;

export type HeldCardHandle = {
	/** Takes over the face-down card under the pointer, which keeps dragging it; without a pointer the card just travels to its spot. */
	grab: (fanCard: HTMLElement, pointer?: PointerSource) => void;
};

/**
 * Measures the gaps of the timeline band once and returns a lookup from a viewport point to the gap
 * nearest horizontally, or undefined when the point is off the band. Gap positions are kept in the
 * band's scrolled content space, so slots that open later neither shift the result nor need a re-measure.
 */
function measureDropTargets() {
	const band = document.querySelector<HTMLElement>('[data-timeline-band]');
	if (!band) return () => undefined;
	const bandOrigin = band.getBoundingClientRect().left - band.scrollLeft;
	const gaps = [...band.querySelectorAll<HTMLElement>('[data-gap-index]')].map(
		element => {
			const { left, width } = element.getBoundingClientRect();
			return { element, centre: left + width / 2 - bandOrigin };
		}
	);
	return (clientX: number, clientY: number) => {
		const { left, right, top, bottom } = band.getBoundingClientRect();
		if (
			clientX < left ||
			clientX > right ||
			clientY < top ||
			clientY > bottom
		) {
			return undefined;
		}
		const contentX = clientX - left + band.scrollLeft;
		return gaps.reduce((nearest, gap) =>
			Math.abs(gap.centre - contentX) < Math.abs(nearest.centre - contentX)
				? gap
				: nearest
		).element;
	};
}

/** Marks the gap a drop would land in, so only that gap expands; no argument clears the mark. */
function markDropTarget(gap?: HTMLElement) {
	const marked = document.querySelector('[data-drop-target]');
	if (marked === gap) return;
	marked?.removeAttribute('data-drop-target');
	gap?.setAttribute('data-drop-target', '');
}

/**
 * The revealed card, face-down until its face arrives. It is dragged by hand, swinging around the point
 * it is held at, and springs back to its spot unless released over a gap; a release over a gap
 * places the card as soon as its face has arrived. It flips once its face has arrived and it is
 * either being dragged or has landed at its spot.
 */
export function HeldCard({
	era,
	revealedCard,
	imageSource,
	physics,
	onPlace,
	ref
}: {
	era: Era | 'mixed';
	/** 'pending' while the card is flipped but its face has not arrived; null while no card is held. */
	revealedCard: HandCard | 'pending' | null;
	imageSource: string | undefined;
	onPlace: (gapIndex: number) => void;
	/** Overrides the era's default handling. */
	physics?: Partial<HeldCardPhysics>;
	ref: Ref<HeldCardHandle>;
}) {
	const cardElement = useRef<HTMLDivElement>(null);
	const dragControls = useDragControls();
	const [queuedGapIndex, setQueuedGapIndex] = useState<number>();
	const [mayFlip, setMayFlip] = useState(false);
	const [dragging, setDragging] = useState(false);
	const [settledSide, setSettledSide] = useState<'back' | 'face'>('back');
	const x = useMotionValue(0);
	const y = useMotionValue(0);
	const fanAngle = useMotionValue(0);
	const originX = useMotionValue(0.5);
	const originY = useMotionValue(0.5);
	const layoutCentreX = useMotionValue(0);
	const layoutCentreY = useMotionValue(0);
	const lightX = useTransform(
		() => (layoutCentreX.get() + x.get()) / innerWidth
	);
	const lightY = useTransform(
		() => (layoutCentreY.get() + y.get()) / innerHeight
	);
	const shrinkTarget = useMotionValue(1);
	const shrinkDistance = useMotionValue(1);
	const shrinkScale = useTransform(() => {
		const progress = Math.min(
			1,
			Math.hypot(x.get(), y.get()) / shrinkDistance.get()
		);
		return 1 + (shrinkTarget.get() - 1) * progress;
	});
	const velocityX = useVelocity(x);
	const velocityY = useVelocity(y);
	const { gain, stiffness, damping, maxDegrees, liftScale } = {
		...physicsByEra[era],
		...physics
	};
	const swing = useSpring(
		useTransform(() => {
			const leverX = 0.5 - originX.get();
			const leverY = 0.5 - originY.get();
			const degrees =
				(velocityX.get() * leverY - velocityY.get() * leverX) * gain;
			return Math.max(-maxDegrees, Math.min(maxDegrees, degrees));
		}),
		{ stiffness, damping }
	);
	const cardRotation = useMotionTemplate`${useTransform(() => fanAngle.get() + swing.get())}deg`;
	// Drag speed toward the top-left light, smoothed, as a value in [-1, 1].
	const glintTilt = useSpring(
		useTransform(() =>
			Math.max(-1, Math.min(1, (-velocityX.get() - velocityY.get()) / 3000))
		),
		{ stiffness: 120, damping: 20 }
	);
	const glossStyle = {
		'--card-rotation': cardRotation,
		'--glint-tilt': glintTilt,
		'--light-x': lightX,
		'--light-y': lightY
	} as MotionStyle;
	const faceArrived = typeof revealedCard === 'object' && revealedCard !== null;
	const flipped = faceArrived && mayFlip;
	const showBack = !(flipped && settledSide === 'face');
	const faceHidden = !flipped && settledSide === 'back';
	const flipSettled = settledSide === (flipped ? 'face' : 'back');
	const shownCardId = flipped ? revealedCard.id : 'pending-back-hand-card-slot';

	const placeCard = useEffectEvent(onPlace);
	const findDropTarget =
		useRef<ReturnType<typeof measureDropTargets>>(undefined);

	useEffect(() => {
		if (faceArrived && queuedGapIndex !== undefined) placeCard(queuedGapIndex);
	}, [faceArrived, queuedGapIndex]);

	function release(pointer?: PointerEvent) {
		document.body.style.cursor = '';
		const gap =
			pointer && findDropTarget.current?.(pointer.clientX, pointer.clientY);
		findDropTarget.current = undefined;
		markDropTarget(gap);
		if (gap) {
			setQueuedGapIndex(Number(gap.dataset['gapIndex']));
			return;
		}
		void Promise.all([
			animate(x, 0, homeSpring),
			animate(y, 0, homeSpring)
		]).then(() => setMayFlip(true));
	}

	function holdAt(pointer: PointerSource, cardRectangle: DOMRect) {
		originX.set((pointer.clientX - cardRectangle.left) / cardRectangle.width);
		originY.set((pointer.clientY - cardRectangle.top) / cardRectangle.height);
		addEventListener('pointerup', release, { once: true });
	}

	useImperativeHandle(ref, () => ({
		grab(fanCard, pointer) {
			markDropTarget();
			setQueuedGapIndex(undefined);
			setMayFlip(false);
			const { a, b } = new DOMMatrix(getComputedStyle(fanCard).transform);
			const fanRectangle = fanCard.getBoundingClientRect();
			const restRectangle = cardElement.current!.getBoundingClientRect();
			const placedCard = document.querySelector(
				'[data-variant="placed"], [data-variant="anchor"]'
			);
			if (placedCard) {
				shrinkTarget.set(
					Math.min(
						1,
						placedCard.getBoundingClientRect().width /
							(restRectangle.width * liftScale)
					)
				);
			}
			shrinkDistance.set(restRectangle.height);
			layoutCentreX.set(restRectangle.x + restRectangle.width / 2 - x.get());
			layoutCentreY.set(restRectangle.y + restRectangle.height / 2 - y.get());
			x.jump(fanRectangle.x - restRectangle.x + x.get());
			y.jump(fanRectangle.y - restRectangle.y + y.get());
			fanAngle.jump((Math.atan2(b, a) * 180) / Math.PI);
			animate(fanAngle, 0, homeSpring);
			if (!pointer) {
				release();
				return;
			}
			// Pointer position in the card's own unrotated frame, so the pivot sits under the finger.
			const angle = Math.atan2(b, a);
			const offsetX = pointer.clientX - fanRectangle.x - fanRectangle.width / 2;
			const offsetY =
				pointer.clientY - fanRectangle.y - fanRectangle.height / 2;
			originX.set(
				0.5 +
					(offsetX * Math.cos(angle) + offsetY * Math.sin(angle)) /
						fanCard.offsetWidth
			);
			originY.set(
				0.5 +
					(offsetY * Math.cos(angle) - offsetX * Math.sin(angle)) /
						fanCard.offsetHeight
			);
			addEventListener('pointerup', release, { once: true });
			dragControls.start(pointer);
		}
	}));

	return (
		<div
			className={`absolute inset-0 -translate-y-[calc(var(--card-width)*1.6)] ${revealedCard ? '' : 'invisible'}`}
		>
			<motion.div
				ref={cardElement}
				drag
				dragControls={dragControls}
				onDragStart={() => {
					setDragging(true);
					findDropTarget.current = measureDropTargets();
					setMayFlip(true);
					document.body.style.cursor = 'grabbing';
				}}
				onDrag={event => {
					const { clientX, clientY } = event as PointerEvent;
					markDropTarget(findDropTarget.current?.(clientX, clientY));
				}}
				onDragEnd={() => setDragging(false)}
				dragMomentum={false}
				style={{ x, y, rotate: fanAngle }}
				whileDrag={{ scale: liftScale }}
				onPointerDown={event =>
					holdAt(event, event.currentTarget.getBoundingClientRect())
				}
				className="pointer-events-auto size-full cursor-grab touch-none select-none active:cursor-grabbing"
			>
				<motion.div
					style={
						{
							rotate: swing,
							scale: shrinkScale,
							originX,
							originY
						} as MotionStyle
					}
					className="size-full [perspective:900px]"
				>
					<motion.div
						className="absolute inset-0"
						initial={false}
						animate={{ opacity: dragging && flipSettled ? 1 : 0 }}
					>
						<TimelineCardShadow
							cardId={shownCardId}
							era={era}
							shadow={liftedShadow}
						/>
					</motion.div>
					<motion.div
						className="size-full [transform-style:preserve-3d]"
						animate={{ rotateY: flipped ? 180 : 0 }}
						transition={{ type: 'spring', stiffness: 120, damping: 16 }}
						onAnimationComplete={() =>
							setSettledSide(flipped ? 'face' : 'back')
						}
					>
						{showBack && (
							<div className="absolute inset-0 [backface-visibility:hidden]">
								<TimelineCardBack
									cardId={shownCardId}
									era={era}
									glossStyle={glossStyle}
								/>
							</div>
						)}
						{faceArrived && imageSource && !faceHidden && (
							<div className="absolute inset-0 [transform:rotateY(180deg)] [backface-visibility:hidden]">
								<TimelineCard
									card={revealedCard}
									era={era}
									variant="hand"
									glossStyle={glossStyle}
									imageSource={imageSource}
								/>
							</div>
						)}
					</motion.div>
				</motion.div>
			</motion.div>
		</div>
	);
}
