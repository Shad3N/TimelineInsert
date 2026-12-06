/** Draws an upward-pointing solid triangle in the current text colour. */
export function PointerTriangle({ className }: { className?: string }) {
	return (
		<svg
			aria-hidden="true"
			viewBox="0 0 12 7"
			preserveAspectRatio="none"
			className={className}
		>
			<path d="M6 0L12 7H0Z" fill="currentColor" />
		</svg>
	);
}
