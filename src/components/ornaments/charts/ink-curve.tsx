import {
	chartHeight,
	chartWidth,
	InkChart
} from '@/components/ornaments/charts/ink-chart';

const peakMargin = 4;

/**
 * Draws a jagged curve of straight segments in ink over a hand-drawn baseline, in the current text colour: the hatched area under the heights, highest as tall as the box.
 * Marks are positions from 0 to 1 along the horizontal axis, each drawn as a vertical line, dashed unless highlighted, in which case it is thick and solid in the accent colour.
 * The chart stretches to the size of its box; marks at either end are drawn in full over its edge.
 */
export function InkCurve({
	heights,
	marks = [],
	className
}: {
	heights: number[];
	marks?: { position: number; isHighlighted?: boolean }[];
	className?: string;
}) {
	const tallest = Math.max(...heights, Number.EPSILON);
	const outline = heights
		.map((height, index) => {
			const x = (index / (heights.length - 1)) * chartWidth;
			const y = chartHeight - (height / tallest) * (chartHeight - peakMargin);
			return `${index === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`;
		})
		.join(' ');
	return (
		<InkChart className={`overflow-visible ${className ?? ''}`}>
			{hatchPaint => (
				<>
					<path
						d={`${outline} L${chartWidth} ${chartHeight} L0 ${chartHeight}Z`}
						fill={hatchPaint}
					/>
					<path
						d={outline}
						fill="none"
						stroke="currentColor"
						strokeWidth="1.5"
						strokeLinejoin="round"
						strokeLinecap="round"
						vectorEffect="non-scaling-stroke"
					/>
					{marks.map(({ position, isHighlighted }, index) => (
						<path
							key={index}
							d={`M${position * chartWidth} 0V${chartHeight}`}
							className={isHighlighted ? 'text-accent' : undefined}
							stroke="currentColor"
							strokeWidth={isHighlighted ? 4 : 2}
							strokeDasharray={isHighlighted ? undefined : '4 3'}
							vectorEffect="non-scaling-stroke"
						/>
					))}
				</>
			)}
		</InkChart>
	);
}
