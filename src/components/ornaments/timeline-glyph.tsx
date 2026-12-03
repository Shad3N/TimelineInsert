/** Draws a horizontal timeline with three tick marks in the current text colour. */
export function TimelineGlyph({ className }: { className?: string }) {
	return (
		<svg
			aria-hidden="true"
			viewBox="0 0 26 14"
			preserveAspectRatio="none"
			className={className}
		>
			<path
				d="M0 7h26M2 3v8M13 1v12M24 3v8"
				fill="none"
				stroke="currentColor"
				strokeWidth="1.5"
			/>
		</svg>
	);
}
