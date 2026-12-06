import './loading-spinner.css';

const shapes = {
	circle: {
		className: 'size-16',
		aspectRatio: 1,
		strokeWidth: 4.5,
		strokeTime: 0.06
	},
	square: {
		className: 'size-16',
		aspectRatio: 1,
		strokeWidth: 4.5,
		strokeTime: 0.06
	},
	rectangle: {
		className: 'aspect-[2/1] w-full',
		aspectRatio: 2,
		strokeWidth: 1.2,
		strokeTime: 0.035
	},
	card: {
		className: 'aspect-[5/7] w-full',
		aspectRatio: 5 / 7,
		strokeWidth: 2,
		strokeTime: 0.05
	}
};
const strokesPerAspectRatio = 14;
const holdDuration = 0.5;
const fadeDuration = 0.3;
const filledInFraction = 0.2;

/** Strokes at 45 degrees side by side across a box as wide as `aspectRatio` times its height; they are drawn one at a time, `strokeTime` seconds each, then held and faded out. The second layer of the loop starts when the first one has finished its pass. */
function HatchLayer({
	aspectRatio,
	strokeWidth,
	strokeTime,
	isMirrored
}: {
	aspectRatio: number;
	strokeWidth: number;
	strokeTime: number;
	isMirrored: boolean;
}) {
	const strokeCount = strokesPerAspectRatio * aspectRatio;
	const drawDuration = strokeCount * strokeTime;
	const passDuration = drawDuration + holdDuration + fadeDuration;
	const startTime =
		(isMirrored ? passDuration : 0) - filledInFraction * drawDuration;
	const drawnEnd = (strokeTime / passDuration) * 100;
	const fadeStart = ((drawDuration + holdDuration) / passDuration) * 100;
	return (
		<svg
			aria-hidden="true"
			viewBox={`0 0 ${100 * aspectRatio} 100`}
			preserveAspectRatio="none"
			className={`hatch-layer absolute inset-0 size-full ${isMirrored ? '-scale-x-100' : ''}`}
			style={{
				animationDuration: `${2 * passDuration}s`,
				animationDelay: `${startTime}s`,
				animationTimingFunction: `linear(0 0%, 0 ${fadeStart}%, 1 100%)`
			}}
		>
			{Array.from({ length: strokeCount }, (_, index) => {
				const offset =
					-100 + (index * (100 * aspectRatio + 100)) / (strokeCount - 1);
				return (
					<path
						key={index}
						d={`M${offset} 104 L${offset + 108} -4`}
						pathLength={1}
						stroke="currentColor"
						strokeWidth={strokeWidth}
						strokeLinecap="round"
						className="hatch-stroke"
						style={{
							animationDuration: `${2 * passDuration}s`,
							animationDelay: `${startTime + index * strokeTime}s`,
							animationTimingFunction: `linear(0 0%, 1 ${drawnEnd}%, 1 100%)`
						}}
					/>
				);
			})}
		</svg>
	);
}

/** The "/" and "\" hatching layers of a shape, filling the nearest positioned ancestor. */
export function HatchFill({ shape }: { shape: keyof typeof shapes }) {
	const { className: _className, ...layerProps } = shapes[shape];
	return (
		<>
			<HatchLayer {...layerProps} isMirrored={false} />
			<HatchLayer {...layerProps} isMirrored />
		</>
	);
}

/** Fills a circle, a square or a wide rectangle with "/" hatching, clears it, then fills it with "\" hatching, in a loop that runs in CSS alone and starts partly drawn. The screen name completes the visible status text "Drawing your ...". */
export function HatchSpinner({
	shape = 'circle',
	screenName
}: {
	shape?: keyof typeof shapes;
	screenName?: string;
}) {
	return (
		<output
			className={`text-ink @container relative grid place-items-center ${shapes[shape].className}`}
		>
			<HatchFill shape={shape} />
			<span
				className={
					screenName
						? 'font-display parchment-text-outline relative text-center text-xl @md:text-2xl @2xl:text-3xl @4xl:text-4xl'
						: 'sr-only'
				}
			>
				{screenName ? `Drawing your ${screenName}...` : 'Loading'}
			</span>
		</output>
	);
}
