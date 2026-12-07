'use client';

import {
	animate,
	motion,
	type MotionStyle,
	type MotionValue,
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

import { LoopingInkHatch } from '@/components/ornaments/strokes/looping-ink-hatch';
import {
	TimelineCard,
	TimelineCardBack,
	TimelineCardBlank,
	TimelineCardShadow
} from '@/components/timeline-card';
import type { Era } from '@/game/eras';
import type { HandCard } from '@/game/types';

const liftedShadow = '0 18px 12px rgb(0 0 0 / 0.35)';
const homeSpring = { type: 'spring', stiffness: 380, damping: 32 } as const;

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

/** Height of the arc the card flies along on its way to a slot, in pixels. */
const flightArcHeight = 60;

type PointerSource = PointerEvent | ReactPointerEvent;

export type HeldCardHandle = {
	/** Takes over the face-down card under the pointer, which keeps dragging it; without a pointer the card just travels to its spot. */
	grab: (fanCard: HTMLElement, pointer?: PointerSource) => void;
};

/**
 * Measures the gaps of the timeline band once and returns a lookup from a viewport point to the gap
 * nearest horizontally, or undefined when the point is off the band. Gap positions are kept in the
 * band's scrolled content space, so slots that open later neither shift the result nor need a re-measure.
 * A repeated point answers as before, so the pointer events a browser replays after the band scrolled
 * under a still pointer cannot retarget.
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
	let previous: { clientX: number; clientY: number; gap?: HTMLElement };
	const locate = (clientX: number, clientY: number) => {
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
		const nearest = gaps.reduce((closest, gap) =>
			Math.abs(gap.centre - contentX) < Math.abs(closest.centre - contentX)
				? gap
				: closest
		).element;
		return nearest;
	};
	return (clientX: number, clientY: number) => {
		if (previous?.clientX !== clientX || previous.clientY !== clientY) {
			previous = { clientX, clientY, gap: locate(clientX, clientY) };
		}
		return previous.gap;
	};
}

/** How long a gap takes to open, in milliseconds. */
const gapOpeningDuration = 300;

/**
 * Scrolls the band frame by frame while the gap opens, so the growing slot stays fully in view and the
 * cards beside it are pushed away; a slot wider than the band keeps its left edge in view.
 */
function keepInView(gap: HTMLElement) {
	const band = gap.closest<HTMLElement>('[data-timeline-band]')!;
	const start = performance.now();
	const step = (now: number) => {
		if (!gap.hasAttribute('data-drop-target')) return;
		const slot = gap.getBoundingClientRect();
		const view = band.getBoundingClientRect();
		band.scrollLeft += Math.min(
			Math.max(0, slot.right - view.right),
			slot.left - view.left
		);
		if (now - start < gapOpeningDuration) requestAnimationFrame(step);
	};
	requestAnimationFrame(step);
}

/** Sets the scale a card shrinks to while it travels, so it ends as wide as the placed cards; `heldWidth` is the width of the card at the start of its travel. */
function shrinkToPlacedWidth(
	shrinkTarget: MotionValue<number>,
	heldWidth: number
) {
	const placedCard = document.querySelector(
		'[data-variant="placed"], [data-variant="anchor"]'
	);
	if (placedCard) {
		shrinkTarget.set(
			Math.min(1, placedCard.getBoundingClientRect().width / heldWidth)
		);
	}
}

/** The gap when a card may be placed there; a blocked gap is none. */
function placeable(gap?: HTMLElement) {
	return gap?.hasAttribute('data-blocked') ? undefined : gap;
}

/** Marks the gap a drop would land in, so only that gap expands; no argument clears the mark. */
function markDropTarget(gap?: HTMLElement) {
	const marked = document.querySelector('[data-drop-target]');
	if (marked === gap) return;
	marked?.removeAttribute('data-drop-target');
	if (!gap) return;
	gap.setAttribute('data-drop-target', '');
	keepInView(gap);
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
	/** Called as soon as a gap is chosen; `landed` settles when the card has reached its slot. */
	onPlace: (gapIndex: number, landed?: PromiseLike<unknown>) => void;
	/** Overrides the era's default handling. */
	physics?: Partial<HeldCardPhysics>;
	ref: Ref<HeldCardHandle>;
}) {
	const cardElement = useRef<HTMLDivElement>(null);
	const dragControls = useDragControls();
	const [queuedGapIndex, setQueuedGapIndex] = useState<number>();
	const [mayFlip, setMayFlip] = useState(false);
	const [readyImageSource, setReadyImageSource] = useState<string>();
	const isFlying = useRef(false);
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
		() => (layoutCentreX.get() + x.get()) / (globalThis.innerWidth || 1)
	);
	const lightY = useTransform(
		() => (layoutCentreY.get() + y.get()) / (globalThis.innerHeight || 1)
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
	const faceReady = faceArrived && readyImageSource === imageSource;
	const flipped = faceReady && mayFlip;
	const faceUp = revealedCard !== null && mayFlip;
	const showBack = !(faceUp && settledSide === 'face');
	const faceHidden = !faceUp && settledSide === 'back';
	const flipSettled = settledSide === (faceUp ? 'face' : 'back');
	const shownCardId = flipped ? revealedCard.id : 'pending-back-hand-card-slot';

	if (revealedCard === null && (mayFlip || settledSide !== 'back')) {
		setMayFlip(false);
		setSettledSide('back');
		setQueuedGapIndex(undefined);
	}

	// A face that arrives without the card having been grabbed is a card handed back: it is shown face up at once.
	if (faceArrived && !mayFlip) {
		setMayFlip(true);
		setSettledSide('face');
		setReadyImageSource(imageSource);
	}
	const flipsAtOnce =
		revealedCard === null || (faceUp && settledSide === 'face');

	useEffect(() => {
		if (revealedCard !== null) return;
		x.jump(0);
		y.jump(0);
		fanAngle.jump(0);
	}, [revealedCard, x, y, fanAngle]);

	const placeCard = useEffectEvent(onPlace);
	const findDropTarget =
		useRef<ReturnType<typeof measureDropTargets>>(undefined);
	const hoverLookup = useRef<ReturnType<typeof measureDropTargets>>(undefined);

	useEffect(() => {
		if (faceArrived && queuedGapIndex !== undefined) placeCard(queuedGapIndex);
	}, [faceArrived, queuedGapIndex]);

	/** Decodes the face as soon as it arrives, so the flip never shows it half-loaded. */
	useEffect(() => {
		if (!imageSource) return;
		let isCancelled = false;
		void (async () => {
			const image = new Image();
			image.src = imageSource;
			await image.decode().catch(() => undefined);
			if (!isCancelled) setReadyImageSource(imageSource);
		})();
		return () => {
			isCancelled = true;
		};
	}, [imageSource]);

	/** Flies the held card along a curve into the slot of a gap, shrinking to the size of a placed card; its placement is requested as the flight starts. */
	const flyTo = useEffectEvent(async (gap: HTMLElement) => {
		isFlying.current = true;
		markDropTarget(gap);
		originX.set(0.5);
		originY.set(0.15);
		const startX = x.get();
		const startY = y.get();
		const heldRectangle = cardElement.current!.getBoundingClientRect();
		const restCentreX = heldRectangle.x + heldRectangle.width / 2 - startX;
		const restCentreY = heldRectangle.y + heldRectangle.height / 2 - startY;
		shrinkToPlacedWidth(shrinkTarget, heldRectangle.width);
		const flight = animate(0, 1, {
			duration: 0.6,
			ease: [0.45, 0, 0.2, 1],
			onUpdate: progress => {
				const slot = gap.getBoundingClientRect();
				x.set(
					startX + (slot.x + slot.width / 2 - restCentreX - startX) * progress
				);
				y.set(
					startY +
						(slot.y + slot.height / 2 - restCentreY - startY) * progress -
						Math.sin(Math.PI * progress) * flightArcHeight
				);
			}
		});
		placeCard(Number(gap.dataset['gapIndex']), flight.finished);
		await flight.finished;
		isFlying.current = false;
		hoverLookup.current = undefined;
	});

	/**
	 * While a face-up card is held and not dragged, the mouse over the timeline band targets the gap
	 * nearest to it like a dragged card does, and a click or tap on the band sends the card to that gap.
	 */
	useEffect(() => {
		if (!flipped || dragging) return;
		const band = document.querySelector<HTMLElement>('[data-timeline-band]');
		if (!band) return;
		const hover = (event: PointerEvent) => {
			if (event.pointerType !== 'mouse' || isFlying.current) return;
			hoverLookup.current ??= measureDropTargets();
			markDropTarget(hoverLookup.current(event.clientX, event.clientY));
		};
		const leave = () => {
			if (isFlying.current) return;
			hoverLookup.current = undefined;
			markDropTarget();
		};
		const choose = (event: MouseEvent) => {
			const isKeyboardClick = event.detail === 0;
			if (
				isKeyboardClick ||
				isFlying.current ||
				!(event.target instanceof Node) ||
				!band.contains(event.target)
			) {
				return;
			}
			event.stopPropagation();
			event.preventDefault();
			const lookup = hoverLookup.current ?? measureDropTargets();
			const gap = placeable(lookup(event.clientX, event.clientY));
			if (gap) void flyTo(gap);
		};
		band.addEventListener('pointermove', hover);
		band.addEventListener('pointerleave', leave);
		document.addEventListener('click', choose, true);
		return () => {
			band.removeEventListener('pointermove', hover);
			band.removeEventListener('pointerleave', leave);
			document.removeEventListener('click', choose, true);
			if (isFlying.current) return;
			hoverLookup.current = undefined;
			markDropTarget();
		};
	}, [flipped, dragging]);

	function release(pointer?: PointerEvent) {
		document.body.style.cursor = '';
		const gap =
			pointer &&
			placeable(findDropTarget.current?.(pointer.clientX, pointer.clientY));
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

	/** Pivots the card around the point at the given share of its width and height, and releases it when the pointer lifts. */
	function holdAt(pivotX: number, pivotY: number) {
		originX.set(pivotX);
		originY.set(pivotY);
		addEventListener('pointerup', release, { once: true });
	}

	useImperativeHandle(ref, () => ({
		grab(fanCard, pointer) {
			markDropTarget();
			setQueuedGapIndex(undefined);
			setMayFlip(true);
			const { a, b } = new DOMMatrix(getComputedStyle(fanCard).transform);
			const fanRectangle = fanCard.getBoundingClientRect();
			const restRectangle = cardElement.current!.getBoundingClientRect();
			shrinkToPlacedWidth(shrinkTarget, restRectangle.width * liftScale);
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
			holdAt(
				0.5 +
					(offsetX * Math.cos(angle) + offsetY * Math.sin(angle)) /
						fanCard.offsetWidth,
				0.5 +
					(offsetY * Math.cos(angle) - offsetX * Math.sin(angle)) /
						fanCard.offsetHeight
			);
			dragControls.start(pointer);
		}
	}));

	return (
		<div
			data-held-slot
			className={`absolute inset-0 -translate-y-[calc(var(--card-width)*0.95)] ${revealedCard ? '' : 'invisible'}`}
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
				onPointerDown={event => {
					const { left, top, width, height } =
						event.currentTarget.getBoundingClientRect();
					holdAt(
						(event.clientX - left) / width,
						(event.clientY - top) / height
					);
				}}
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
						animate={{ rotateY: faceUp ? 180 : mayFlip ? 90 : 0 }}
						transition={
							flipsAtOnce
								? { duration: 0 }
								: faceUp
									? { duration: 0.24, ease: 'easeOut' }
									: { duration: 0.16, ease: 'easeIn' }
						}
						onAnimationComplete={() => setSettledSide(faceUp ? 'face' : 'back')}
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
						{!faceHidden && (
							<div className="absolute inset-0 [transform:rotateY(180deg)] [backface-visibility:hidden]">
								{faceReady && imageSource ? (
									<TimelineCard
										card={revealedCard}
										era={era}
										variant="hand"
										glossStyle={glossStyle}
										imageSource={imageSource}
									/>
								) : (
									<TimelineCardBlank
										cardId={shownCardId}
										era={era}
										glossStyle={glossStyle}
									>
										<LoopingInkHatch aspectRatio={5 / 7} />
									</TimelineCardBlank>
								)}
							</div>
						)}
					</motion.div>
				</motion.div>
			</motion.div>
		</div>
	);
}
