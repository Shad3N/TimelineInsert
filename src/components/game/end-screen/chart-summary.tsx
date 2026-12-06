/** The share of players, in percent, a player must beat to be congratulated on it. */
const beatenPercentThreshold = 75;

/** The one line under a chart: `recordText` for a player who holds the record, `beatenText` for one who beat enough players, `plainText` otherwise. */
export function ChartSummary({
	isRecord,
	recordText,
	beatenPercent,
	beatenText,
	plainText
}: {
	isRecord: boolean;
	recordText: string;
	beatenPercent: number;
	beatenText: string;
	plainText: string;
}) {
	return (
		<p className="font-display mt-2 text-center text-lg">
			{isRecord
				? recordText
				: beatenPercent >= beatenPercentThreshold
					? beatenText
					: plainText}
		</p>
	);
}
