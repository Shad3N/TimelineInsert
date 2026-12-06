/** Draws a hand-drawn round cookie with a bite out of its upper right edge and three chocolate chips in the current text colour. */
export function Cookie({ className }: { className?: string }) {
	return (
		<svg aria-hidden="true" viewBox="0 0 24 24" className={className}>
			<path
				d="M12 2.5C6.6 2.4 2.4 6.7 2.5 12.1C2.6 17.6 6.6 21.6 12 21.5C17.4 21.4 21.6 17.4 21.5 12C19 12.6 16.8 10.6 17 8.4C14.6 8.6 12.6 6.2 12 2.5Z"
				fill="none"
				stroke="currentColor"
				strokeWidth={1.5}
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
			<g fill="currentColor">
				<circle cx="8.5" cy="9" r="1.4" />
				<circle cx="14" cy="14" r="1.5" />
				<circle cx="8.8" cy="15.5" r="1.2" />
			</g>
		</svg>
	);
}
