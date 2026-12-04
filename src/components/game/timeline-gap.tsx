/** A spot on the timeline where a card can be inserted: a thin tick that opens into an outline of a placed card while a dragged card targets it. The outline is sized so that the card placed there takes exactly the slot's footprint. Each gap carries an invisible hit area wide enough for a finger. */
export function TimelineGap({
	gapIndex,
	isHoldingCard,
	onPlace
}: {
	gapIndex: number;
	isHoldingCard: boolean;
	onPlace: (gapIndex: number) => void;
}) {
	return (
		<li className="flex">
			<button
				type="button"
				data-gap-index={gapIndex}
				aria-label={`Place card at position ${gapIndex + 1}`}
				disabled={!isHoldingCard}
				onClick={() => onPlace(gapIndex)}
				className="group relative flex h-[calc(var(--card-width)*1.4)] w-5 items-center justify-center transition-[width] duration-200 after:absolute after:inset-y-0 after:left-1/2 after:w-[max(100%,2.75rem)] after:-translate-x-1/2 enabled:cursor-pointer data-drop-target:w-[calc(var(--card-width)+2.5rem)]"
			>
				<span className="group-data-drop-target:border-accent group-data-drop-target:text-accent h-8 w-0.5 bg-current transition-all duration-200 group-data-drop-target:h-full group-data-drop-target:w-(--card-width) group-data-drop-target:border-2 group-data-drop-target:border-dashed group-data-drop-target:bg-transparent" />
			</button>
		</li>
	);
}
