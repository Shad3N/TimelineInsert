/** Draws a solid five-pointed star with softly rounded tips in the current text colour. */
export function InkStar({ className }: { className?: string }) {
	return (
		<svg aria-hidden="true" viewBox="0 0 24 24" className={className}>
			<path
				d="M12 2 L14.8 8.9 L22 9.4 L16.5 14.1 L18.3 21.2 L12 17.3 L5.7 21.2 L7.5 14.1 L2 9.4 L9.2 8.9 Z"
				fill="currentColor"
				stroke="currentColor"
				strokeWidth={1.5}
				strokeLinejoin="round"
			/>
		</svg>
	);
}
