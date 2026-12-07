import { type ReactNode, useId } from 'react';

export const chartWidth = 120;
export const chartHeight = 100;

/**
 * The drawing surface of an inked chart over a hand-drawn baseline, in the current text colour.
 * Children draw in a 120 × 100 coordinate space, receive the paint of the ink hatching and stretch with the box.
 */
export function InkChart({
	children,
	className
}: {
	children: (hatchPaint: string) => ReactNode;
	className?: string;
}) {
	const hatchId = useId();
	return (
		<svg
			aria-hidden="true"
			viewBox={`0 0 ${chartWidth} ${chartHeight}`}
			preserveAspectRatio="none"
			className={className}
		>
			<defs>
				<pattern
					id={hatchId}
					width="3"
					height="3"
					patternUnits="userSpaceOnUse"
					patternTransform="rotate(45)"
				>
					<path d="M0 0V3" stroke="currentColor" strokeWidth="0.7" />
				</pattern>
			</defs>
			{children(`url(#${hatchId})`)}
			<path
				d={`M0 ${chartHeight - 0.3} Q${chartWidth * 0.26} ${chartHeight - 1} ${chartWidth / 2} ${chartHeight - 0.4} T${chartWidth} ${chartHeight - 0.6}`}
				fill="none"
				stroke="currentColor"
				strokeWidth="2"
				strokeLinecap="round"
				vectorEffect="non-scaling-stroke"
			/>
		</svg>
	);
}
