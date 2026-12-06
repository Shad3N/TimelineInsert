/** Draws the jagged outline of a torn notch in the current text colour. */
export function TearShade({ className }: { className?: string }) {
	return (
		<svg
			aria-hidden="true"
			viewBox="0 0 62 16"
			preserveAspectRatio="none"
			className={className}
		>
			<polygon
				points="62 4 52 5 41 5.5 30 7 18 8.5 4 10 17 10.3 29 10.1 41 10.6 52 10.9 62 11.5"
				fill="none"
				stroke="currentColor"
				strokeWidth="1.5"
				strokeLinejoin="miter"
			/>
		</svg>
	);
}
