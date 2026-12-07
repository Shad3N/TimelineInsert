import { motion } from 'motion/react';

const defaultStrokeCount = 9;
const strokeDuration = 0.12;

const firstOffset = { 'left-to-right': -10, 'top-to-bottom': -30 };
const lastOffset = 100;

/** The path of one stroke in the box; strokes of one hatch sit side by side in the direction of `order`, the first and last reaching the corners it starts and ends in. With an `aspectRatio` the box is 100 high and `aspectRatio` times 100 wide, and the strokes run at 45 degrees from the left edge to the right. */
function strokePath(
	order: 'left-to-right' | 'top-to-bottom',
	index: number,
	strokeCount: number,
	aspectRatio?: number
) {
	if (aspectRatio) {
		const width = 100 * aspectRatio;
		const offset = -100 + (index * (width + 100)) / (strokeCount - 1);
		return `M${offset} 104 L${offset + 108} -4`;
	}
	const start = firstOffset[order];
	const offset = start + (index * (lastOffset - start)) / (strokeCount - 1);
	return order === 'left-to-right'
		? `M${offset} 104 L${offset + 30} -4`
		: `M-4 ${offset + 30} L104 ${offset}`;
}

/**
 * Scribbles quick diagonal strokes one after another across the positioned parent in the current text colour: from the left edge to the right, or from the top edge downward.
 * The strokes then stay drawn or fade out; `onComplete` is called when that has finished. Without animation the strokes appear drawn at once.
 */
export function InkHatch({
	order = 'left-to-right',
	fadesOut = true,
	isAnimated = true,
	strokeDelay = 0.045,
	strokeWidth = 3,
	strokeCount = defaultStrokeCount,
	aspectRatio,
	onComplete
}: {
	order?: 'left-to-right' | 'top-to-bottom';
	fadesOut?: boolean;
	isAnimated?: boolean;
	/** Seconds between the starts of two strokes. */
	strokeDelay?: number;
	/** Stroke width in pixels. */
	strokeWidth?: number;
	/** How many strokes the hatch has. */
	strokeCount?: number;
	/** Width over height of the parent; when given, the strokes run at 45 degrees from the left edge to the right whatever the shape. */
	aspectRatio?: number;
	onComplete?: () => void;
}) {
	return (
		<motion.svg
			aria-hidden="true"
			viewBox={`0 0 ${100 * (aspectRatio ?? 1)} 100`}
			preserveAspectRatio="none"
			className="absolute inset-0 size-full"
			initial={{ opacity: 1 }}
			animate={{ opacity: fadesOut ? [1, 1, 0] : 1 }}
			transition={{ duration: 0.8, times: [0, 0.6, 1] }}
			onAnimationComplete={fadesOut ? onComplete : undefined}
		>
			{Array.from({ length: strokeCount }, (_, index) => (
				<motion.path
					key={index}
					d={strokePath(order, index, strokeCount, aspectRatio)}
					stroke="currentColor"
					strokeWidth={strokeWidth}
					strokeLinecap="round"
					vectorEffect="non-scaling-stroke"
					initial={isAnimated ? { pathLength: 0 } : false}
					animate={{ pathLength: 1 }}
					transition={{ duration: strokeDuration, delay: index * strokeDelay }}
					onAnimationComplete={
						!fadesOut && index === strokeCount - 1 ? onComplete : undefined
					}
				/>
			))}
		</motion.svg>
	);
}
