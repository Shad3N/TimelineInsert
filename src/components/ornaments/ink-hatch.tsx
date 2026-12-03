import { motion } from 'motion/react';

const strokeCount = 9;
const strokeDelay = 0.045;

/** Scribbles quick diagonal strokes one after another across the positioned parent in the current text colour, then fades them out and calls `onComplete`. */
export function InkHatch({ onComplete }: { onComplete: () => void }) {
	return (
		<motion.svg
			aria-hidden="true"
			viewBox="0 0 100 100"
			preserveAspectRatio="none"
			className="absolute inset-0 size-full"
			initial={{ opacity: 1 }}
			animate={{ opacity: [1, 1, 0] }}
			transition={{ duration: 0.8, times: [0, 0.6, 1] }}
			onAnimationComplete={onComplete}
		>
			{Array.from({ length: strokeCount }, (_, index) => {
				const offset = index * (110 / (strokeCount - 1)) - 10;
				return (
					<motion.path
						key={index}
						d={`M${offset} 104 L${offset + 30} -4`}
						stroke="currentColor"
						strokeWidth={3}
						strokeLinecap="round"
						vectorEffect="non-scaling-stroke"
						initial={{ pathLength: 0 }}
						animate={{ pathLength: 1 }}
						transition={{ duration: 0.12, delay: index * strokeDelay }}
					/>
				);
			})}
		</motion.svg>
	);
}
