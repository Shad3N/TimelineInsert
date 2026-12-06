/** A spot on the timeline where a card can be inserted: a thin tick that opens into an outline of a placed card while a dragged card targets it. A blocked gap accepts no card: its tick is red with a red cross beneath, and the outline opening there is filled red. The marks fade out when `isFading` is set. The outline is sized so that the card placed there takes exactly the slot's footprint. Each gap carries an invisible hit area wide enough for a finger. */
export function TimelineGap({
	gapIndex,
	isHoldingCard,
	isBlocked,
	isFading,
	onPlace
}: {
	gapIndex: number;
	isHoldingCard: boolean;
	isBlocked: boolean;
	isFading: boolean;
	onPlace: (gapIndex: number) => void;
}) {
	return (
		<li className="flex">
			<button
				type="button"
				data-gap-index={gapIndex}
				aria-label={`Place card at position ${gapIndex + 1}`}
				data-blocked={isBlocked || undefined}
				disabled={!isHoldingCard || isBlocked}
				onClick={() => onPlace(gapIndex)}
				className="group relative flex h-[calc(var(--card-width)*1.4+2*var(--slot-margin))] w-5 items-center justify-center transition-[width] duration-200 after:absolute after:inset-y-0 after:left-1/2 after:w-[max(100%,2.75rem)] after:-translate-x-1/2 enabled:cursor-pointer data-drop-target:w-[calc(var(--card-width)+2*var(--slot-margin)+var(--card-width)*0.3)]"
			>
				<span className="group-data-drop-target:text-accent [container-type:size] relative h-[calc(var(--card-width)*0.25)] w-0.5 bg-current transition-all duration-200 group-data-drop-target:h-full group-data-drop-target:w-[calc(var(--card-width)+2*var(--slot-margin))] group-data-drop-target:bg-transparent group-data-drop-target:p-(--slot-margin)">
					<span className="timeline-slot border-accent absolute inset-0 border-2 border-dashed opacity-0 transition-opacity duration-200 group-data-blocked:bg-wrong/25 group-data-drop-target:opacity-100" />
				</span>
				{(isBlocked || isFading) && (
					<span
						aria-hidden="true"
						className="gap-blocked-marks"
						data-fading={isFading || undefined}
					>
						<span className="timeline-entry-year" data-year-state="rejected" />
					</span>
				)}
			</button>
		</li>
	);
}
