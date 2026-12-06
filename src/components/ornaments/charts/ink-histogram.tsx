import {
	chartHeight,
	chartWidth,
	InkChart
} from '@/components/ornaments/charts/ink-chart';

/** The outline of one hand-inked bar: slightly leaning sides and a bumpy top, varied by its index. */
function barPath(index: number, top: number, step: number) {
	const left = index * step + step * 0.1;
	const width = step * 0.8;
	const lean = ((index * 7) % 5) * 0.2;
	const bump = ((index * 3) % 4) * 0.6;
	return `M${left} ${chartHeight} L${left + lean} ${top + bump} Q${left + width / 2} ${top - bump} ${left + width - lean} ${top + 0.5} L${left + width} ${chartHeight}`;
}

/**
 * Draws a bar chart in ink over a hand-drawn baseline, in the current text colour: one hatched bar per count, tallest as high as the box.
 * The highlighted bar is drawn solid in the accent colour. The chart stretches to the size of its box.
 */
export function InkHistogram({
	counts,
	highlightedIndex,
	className
}: {
	counts: number[];
	highlightedIndex?: number;
	className?: string;
}) {
	const tallest = Math.max(...counts, 1);
	const step = chartWidth / counts.length;
	return (
		<InkChart className={className}>
			{hatchPaint =>
				counts.map((count, index) => {
					if (count === 0) return null;
					const top = chartHeight - (count / tallest) * (chartHeight - 4);
					const isHighlighted = index === highlightedIndex;
					return (
						<path
							key={index}
							d={barPath(index, top, step)}
							className={isHighlighted ? 'text-accent' : undefined}
							fill={isHighlighted ? 'currentColor' : hatchPaint}
							fillOpacity={isHighlighted ? 0.45 : 1}
							stroke="currentColor"
							strokeWidth="1.5"
							strokeLinejoin="round"
							vectorEffect="non-scaling-stroke"
						/>
					);
				})
			}
		</InkChart>
	);
}
