import { PointerTriangle } from '@/components/ornaments/symbols/pointer-triangle';

/** The colour of the marker for the best result of all players. */
export const recordMarkerClassName = 'text-gold';

/** A label under a chart with a pointer up at `position`, from 0 at the left edge to 1 at the right. It sits in a relatively positioned row. The label is centred on the pointer. */
export function ChartMarker({
	position,
	label,
	className = 'text-ink-muted'
}: {
	position: number;
	label: string;
	className?: string;
}) {
	return (
		<span
			className={`font-display absolute top-0 flex w-0 flex-col items-center text-base ${className}`}
			style={{ left: `${position * 100}%` }}
		>
			<PointerTriangle className="h-[7px] w-3" />
			<span className="whitespace-nowrap">{label}</span>
		</span>
	);
}

/** The largest distance between two markers, as a share of the row, up to which their labels share one group. */
const labelGroupDistance = 0.4;

/** The share of the row at either end within which a label group is held to that end instead of being centred. */
const rowEdgeMargin = 0.15;

/** One row of chart markers on a shared baseline: a pointer at each position and, beneath, the labels with their values. Labels of markers that lie close together sit side by side in one group, centred on the group or held to the nearest end of the row. */
export function ChartMarkerRow({
	markers
}: {
	markers: {
		position: number;
		label: string;
		value: string;
		className: string;
	}[];
}) {
	const labelGroups = markers
		.toSorted((a, b) => a.position - b.position)
		.reduce<(typeof markers)[]>((groups, marker) => {
			const lastGroup = groups.at(-1);
			if (
				lastGroup &&
				marker.position - lastGroup.at(-1)!.position <= labelGroupDistance
			) {
				lastGroup.push(marker);
			} else {
				groups.push([marker]);
			}
			return groups;
		}, []);
	return (
		<div aria-hidden="true" className="relative h-14">
			{markers.map(({ position, label, className }) => (
				<span
					key={label}
					className={`absolute top-0 -translate-x-1/2 ${className}`}
					style={{ left: `${position * 100}%` }}
				>
					<PointerTriangle className="h-[7px] w-3" />
				</span>
			))}
			{labelGroups.map(group => {
				const firstPosition = group[0]!.position;
				const lastPosition = group.at(-1)!.position;
				return (
					<div
						key={group[0]!.label}
						className={`font-display absolute top-[7px] flex gap-3 text-base whitespace-nowrap ${
							firstPosition < rowEdgeMargin
								? 'left-0'
								: lastPosition > 1 - rowEdgeMargin
									? 'right-0'
									: '-translate-x-1/2'
						}`}
						style={
							firstPosition < rowEdgeMargin || lastPosition > 1 - rowEdgeMargin
								? undefined
								: { left: `${((firstPosition + lastPosition) / 2) * 100}%` }
						}
					>
						{group.map(({ label, value, className }) => (
							<span
								key={label}
								className={`flex flex-col items-center ${className}`}
							>
								{label}
								<span className="font-sans text-sm [font-variant-numeric:lining-nums_tabular-nums]">
									{value}
								</span>
							</span>
						))}
					</div>
				);
			})}
		</div>
	);
}
