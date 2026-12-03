/** Draws a single round drop of ink in the current text colour. */
export function InkDrip({ className }: { className?: string }) {
	return (
		<svg
			aria-hidden="true"
			viewBox="0 0 6 7"
			preserveAspectRatio="none"
			className={className}
		>
			<path
				d="M3 0.5C4.8 0.6 5.8 2.4 5.4 4.2C5 6 3.6 6.6 2.4 6.3C0.9 5.9 0.3 4.3 0.8 2.7C1.2 1.4 1.9 0.5 3 0.5Z"
				fill="currentColor"
			/>
		</svg>
	);
}
