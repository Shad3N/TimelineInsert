import {
	ChartMarkerRow,
	recordMarkerClassName
} from '@/components/game/end-screen/chart-marker';
import { ChartSummary } from '@/components/game/end-screen/chart-summary';
import { InkCurve } from '@/components/ornaments/charts/ink-curve';

/** The curve of all players' results from `from` at the left to `to` at the right, with the median, the record and the player's own value marked. `isRecord` tells whether the player holds the record. */
export function ComparisonChart({
	heights,
	from,
	to,
	median,
	own,
	record,
	recordLabel,
	isRecord,
	formatValue,
	description,
	summary
}: {
	heights: number[];
	from: number;
	to: number;
	median: number;
	own: number;
	record: number;
	recordLabel: string;
	isRecord: boolean;
	formatValue: (value: number) => string;
	description: string;
	summary: Omit<Parameters<typeof ChartSummary>[0], 'isRecord'>;
}) {
	const positionOf = (value: number) =>
		Math.min(1, Math.max(0, (value - from) / (to - from)));
	const ownPosition = positionOf(own);
	const medianPosition = positionOf(median);
	return (
		<figure>
			<InkCurve
				heights={heights}
				marks={[
					{ position: medianPosition },
					{ position: ownPosition, isHighlighted: true }
				]}
				className="h-40 w-full"
			/>
			<div
				aria-hidden="true"
				className="text-ink-muted mt-1 flex justify-between font-sans text-sm [font-variant-numeric:lining-nums_tabular-nums]"
			>
				<span>{formatValue(from)}</span>
				<span>{formatValue(to)}</span>
			</div>
			<ChartMarkerRow
				markers={[
					{
						position: medianPosition,
						label: 'Median',
						value: formatValue(median),
						className: 'text-ink-muted'
					},
					isRecord
						? {
								position: ownPosition,
								label: `${recordLabel} (you)`,
								value: formatValue(own),
								className: recordMarkerClassName
							}
						: {
								position: ownPosition,
								label: 'You',
								value: formatValue(own),
								className: 'text-accent'
							},
					...(isRecord
						? []
						: [
								{
									position: positionOf(record),
									label: recordLabel,
									value: formatValue(record),
									className: recordMarkerClassName
								}
							])
				]}
			/>
			<ChartSummary isRecord={isRecord} {...summary} />
			<figcaption className="sr-only">
				{description}, from {formatValue(from)} to {formatValue(to)}.{' '}
				{recordLabel} {formatValue(record)}. Median {formatValue(median)}. You{' '}
				{formatValue(own)}.
			</figcaption>
		</figure>
	);
}
