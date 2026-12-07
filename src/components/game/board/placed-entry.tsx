'use client';

import { animate as animateElement, useAnimate } from 'motion/react';
import {
	type AnimationEvent,
	type ComponentProps,
	type CSSProperties,
	useEffect,
	useEffectEvent,
	useLayoutEffect,
	useRef,
	useState
} from 'react';
import { createPortal } from 'react-dom';

import './placed-entry.css';

import { formatYear, TimelineCard } from '@/components/timeline-card';
import type { Era } from '@/game/eras';
import type { TimelineDate } from '@/types';

/** 'anchor' is a card that was on the timeline from the start; 'pending' awaits the server's judgement. */
export type PlacedEntryStatus = 'anchor' | 'pending' | 'correct' | 'rejected';

/** The slot's size in pixels and the radius of its corners. */
type Outline = { width: number; height: number; radius: number };

/** The strokes that continue the outline below the slot, ending in the symbol of the outcome. */
type Symbol = {
	connector: string;
	/** The two strokes of the cross; empty for a year. */
	crossStrokes: string[];
	year?: {
		x: number;
		y: number;
		style: CSSProperties;
	};
};

type Stage = 'trace' | 'met' | 'drawn' | 'undrawn';

type Flight = { from: DOMRect; to: DOMRect | undefined };

export function shouldRenderYearElement({
	date,
	isJudgedLive,
	isJudged,
	isRejected,
	stage
}: {
	date: TimelineDate | undefined;
	isJudgedLive: boolean;
	isJudged: boolean;
	isRejected: boolean;
	stage: Stage;
}) {
	return (
		(date !== undefined &&
			(!isJudgedLive || (isJudged && stage !== 'trace'))) ||
		(isRejected && isJudgedLive && stage !== 'trace')
	);
}

const crossHalfSize = 9;
const connectorDuration = 0.06;
const crossDuration = 0.05;

/** The path of the slot outline's right half, from the top centre down the side to the bottom centre, along the middle of the border. */
function halfOutlinePath({ width, height, radius }: Outline) {
	const inset = 1;
	const right = width - inset;
	const bottom = height - inset;
	const corner = radius - inset;
	return `M ${width / 2} ${inset} H ${right - corner} A ${corner} ${corner} 0 0 1 ${right} ${inset + corner} V ${bottom - corner} A ${corner} ${corner} 0 0 1 ${right - corner} ${bottom} H ${width / 2}`;
}

/** Finds where the symbol goes, in the coordinates of the entry, from the year element laid out under the card. */
function measureSymbol(
	entry: HTMLElement,
	yearElement: HTMLElement,
	isRejected: boolean
): Symbol {
	const origin = entry.getBoundingClientRect();
	const box = yearElement.getBoundingClientRect();
	const range = document.createRange();
	range.selectNodeContents(yearElement);
	const text = range.getBoundingClientRect();
	const target = isRejected || text.width === 0 ? box : text;
	const x = target.left + target.width / 2 - origin.left;
	const y = target.top + target.height / 2 - origin.top;
	const half = isRejected ? crossHalfSize : target.height / 2;
	const startY = origin.height - 1;
	const endY = y - half - 2;
	const font = getComputedStyle(yearElement);
	return {
		connector: `M ${origin.width / 2} ${startY} L ${x} ${endY}`,
		crossStrokes: isRejected
			? [
					`M ${x - half} ${y - half} L ${x + half} ${y + half}`,
					`M ${x + half} ${y - half} L ${x - half} ${y + half}`
				]
			: [],
		year: isRejected
			? undefined
			: {
					x,
					y,
					style: {
						fontFamily: font.fontFamily,
						fontSize: font.fontSize,
						fontWeight: font.fontWeight,
						letterSpacing: font.letterSpacing
					}
				}
	};
}

/** A line drawn along a path; `delay` and `duration` are in seconds. */
function Stroke({
	path,
	duration,
	delay = 0,
	isMirrored = false,
	onAnimationEnd
}: {
	path: string;
	duration?: number;
	delay?: number;
	isMirrored?: boolean;
	onAnimationEnd?: (event: AnimationEvent) => void;
}) {
	return (
		<div
			className="placed-entry-trace"
			data-mirrored={isMirrored || undefined}
			style={
				{
					'--trace-duration': duration && `${duration}s`,
					'--trace-delay': `${delay}s`
				} as CSSProperties
			}
		>
			<svg>
				<path d={path} pathLength={1} onAnimationEnd={onAnimationEnd} />
			</svg>
		</div>
	);
}

/** The rejected card travelling over the page from its slot to where the held card rests. */
function FlyingCard({
	card,
	era,
	imageSource,
	flight,
	onArrive
}: {
	card: ComponentProps<typeof TimelineCard>['card'];
	era: Era | 'mixed';
	imageSource: string;
	flight: Flight;
	onArrive: () => void;
}) {
	const element = useRef<HTMLDivElement>(null);
	const arrive = useEffectEvent(onArrive);
	const { from, to } = flight;

	useEffect(() => {
		const controls = animateElement(
			element.current!,
			to
				? {
						x: to.x + to.width / 2 - (from.x + from.width / 2),
						y: to.y + to.height / 2 - (from.y + from.height / 2),
						scale: to.width / from.width
					}
				: { y: innerHeight, rotate: -20, opacity: [1, 1, 0] },
			{ duration: 0.5, ease: [0.4, 0, 0.2, 1], times: [0, 0.75, 1] }
		);
		let isCancelled = false;
		void (async () => {
			await controls;
			if (!isCancelled) arrive();
		})();
		return () => {
			isCancelled = true;
			controls.cancel();
		};
	}, [from, to]);

	return (
		<div
			ref={element}
			className="pointer-events-none fixed z-50"
			style={
				{
					'left': from.x,
					'top': from.y,
					'width': from.width,
					'--card-width': `${from.width}px`
				} as CSSProperties
			}
		>
			<TimelineCard
				card={card}
				era={era}
				variant="placed"
				imageSource={imageSource}
			/>
		</div>
	);
}

/**
 * A card on the timeline inside the outline of its slot. A card placed during the game is judged by
 * its slot: the outline is traced from the top centre down both sides while the verdict is open, then
 * changes colour and the line flows on below the card into the year or a cross. The drawing then
 * fades; a rejected card flies back to the held card's place and the slot closes. A card that was already placed when the game
 * loaded shows none of this.
 */
export function PlacedEntry({
	card,
	era,
	status,
	date,
	imageSource,
	onRejectionSettled,
	onCorrectSettled
}: {
	card: ComponentProps<typeof TimelineCard>['card'];
	era: Era | 'mixed';
	status: PlacedEntryStatus;
	/** The card's date once the server has revealed it; the year is drawn from it. */
	date: TimelineDate | undefined;
	imageSource: string;
	/** Called once a rejected card has left the slot and the slot has closed. */
	onRejectionSettled: () => void;
	/** Called once the drawing of a correctly placed card has faded. */
	onCorrectSettled: () => void;
}) {
	const [scope, animate] = useAnimate<HTMLLIElement>();
	const slot = useRef<HTMLSpanElement>(null);
	const yearElement = useRef<HTMLSpanElement>(null);
	const [isJudgedLive] = useState(status === 'pending');
	const [outline, setOutline] = useState<Outline>();
	const [symbol, setSymbol] = useState<Symbol>();
	const [stage, setStage] = useState<Stage>('trace');
	const [flight, setFlight] = useState<Flight>();
	const isLeftover = status === 'rejected' && !isJudgedLive;
	const isJudged = status === 'correct' || status === 'rejected';
	const isRejected = status === 'rejected';
	const phase = !isJudgedLive
		? 'settled'
		: stage === 'trace'
			? 'trace'
			: stage === 'met'
				? isJudged
					? 'judged'
					: 'hold'
				: stage === 'undrawn'
					? isRejected
						? 'closing'
						: 'settled'
					: 'undrawing';
	const settleRejection = useEffectEvent(onRejectionSettled);
	const settleCorrect = useEffectEvent(onCorrectSettled);

	useLayoutEffect(() => {
		const element = slot.current;
		if (!element) return;
		setOutline({
			width: element.offsetWidth,
			height: element.offsetHeight,
			radius: parseFloat(
				getComputedStyle(element.firstElementChild!).borderTopLeftRadius
			)
		});
	}, []);

	useLayoutEffect(() => {
		if (phase !== 'judged' || !scope.current || !yearElement.current) return;
		setSymbol(measureSymbol(scope.current, yearElement.current, isRejected));
	}, [phase, scope, isRejected]);

	useLayoutEffect(() => {
		const cardElement = scope.current?.querySelector('.timeline-card');
		if (phase !== 'closing' || !cardElement) return;
		setFlight({
			from: cardElement.getBoundingClientRect(),
			to: document.querySelector('[data-held-slot]')?.getBoundingClientRect()
		});
	}, [phase, scope]);

	useEffect(() => {
		if (phase !== 'closing') return;
		const controls = animate(
			scope.current,
			{ width: 0, marginRight: '-1.25rem' },
			{ duration: 0.3 }
		);
		return () => controls.cancel();
	}, [phase, animate, scope]);

	/** A rejected card that mounts without having been judged here has no animation to play; it is handed back at once. */
	useEffect(() => {
		if (isLeftover) settleRejection();
	}, [isLeftover]);

	const endsDrawing = (event: AnimationEvent) => {
		if (event.animationName === 'trace-draw') setStage('drawn');
	};
	const hasYearElement = shouldRenderYearElement({
		date,
		isJudgedLive,
		isJudged,
		isRejected,
		stage
	});
	const isYearHidden = isJudgedLive && (isRejected || phase === 'judged');

	if (isLeftover) return null;

	return (
		<li
			ref={scope}
			className="placed-entry"
			data-status={status}
			data-closing={phase === 'closing' || undefined}
		>
			{isJudgedLive && (
				<span
					ref={slot}
					aria-hidden="true"
					className="placed-entry-slot"
					data-phase={phase}
					data-verdict={isJudged && stage !== 'trace' ? status : undefined}
					onAnimationEnd={event => {
						if (event.animationName !== 'slot-fade') return;
						setStage('undrawn');
						if (!isRejected) settleCorrect();
					}}
				>
					<span className="timeline-slot placed-entry-measure" />
					{outline && stage !== 'undrawn' && (
						<>
							{[false, true].map(isMirrored => (
								<Stroke
									key={String(isMirrored)}
									path={halfOutlinePath(outline)}
									isMirrored={isMirrored}
									onAnimationEnd={
										isMirrored
											? undefined
											: () =>
													setStage(current =>
														current === 'trace' ? 'met' : current
													)
									}
								/>
							))}
							{symbol && (
								<>
									<Stroke
										path={symbol.connector}
										duration={connectorDuration}
									/>
									{symbol.crossStrokes.map((path, index) => (
										<Stroke
											key={path}
											path={path}
											duration={crossDuration}
											delay={connectorDuration + index * crossDuration}
											onAnimationEnd={
												index === symbol.crossStrokes.length - 1
													? endsDrawing
													: undefined
											}
										/>
									))}
									{symbol.year && (
										<svg className="placed-entry-year-trace">
											<text
												x={symbol.year.x}
												y={symbol.year.y}
												style={
													{
														...symbol.year.style,
														'--trace-delay': `${connectorDuration}s`
													} as CSSProperties
												}
												onAnimationEnd={event => {
													if (event.animationName === 'year-fill')
														setStage('drawn');
												}}
											>
												{date && formatYear(date)}
											</text>
										</svg>
									)}
								</>
							)}
						</>
					)}
				</span>
			)}
			<TimelineCard
				card={{
					...card,
					date: hasYearElement && !isYearHidden ? date : undefined
				}}
				era={era}
				variant="placed"
				imageSource={imageSource}
			/>
			{hasYearElement && (
				<span
					ref={yearElement}
					className="timeline-entry-year font-display"
					data-year-state={isRejected ? 'rejected' : 'written'}
					data-reveal={
						isJudgedLive ? (isYearHidden ? 'hidden' : 'shown') : undefined
					}
				>
					{date ? formatYear(date) : null}
				</span>
			)}
			{flight &&
				createPortal(
					<FlyingCard
						card={card}
						era={era}
						imageSource={imageSource}
						flight={flight}
						onArrive={onRejectionSettled}
					/>,
					document.body
				)}
		</li>
	);
}
