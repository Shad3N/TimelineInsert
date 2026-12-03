/** Draws a ring enclosing the letter T above a timeline glyph, in the current text colour. */
export function StampSeal({ className }: { className?: string }) {
	return (
		<svg aria-hidden="true" viewBox="0 0 72 72" className={className}>
			<circle
				cx="36"
				cy="36"
				r="33"
				fill="none"
				stroke="currentColor"
				strokeWidth="2.5"
			/>
			<text
				x="36"
				y="37"
				textAnchor="middle"
				fontSize="30"
				fill="currentColor"
				className="font-display"
			>
				T
			</text>
			<path
				d="M23 47h26M25 43v8M36 41v12M47 43v8"
				fill="none"
				stroke="currentColor"
				strokeWidth="2"
			/>
		</svg>
	);
}
