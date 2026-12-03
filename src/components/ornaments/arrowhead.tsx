/** Draws a solid arrowhead in the current text colour, its tip facing the given direction. */
export function Arrowhead({
	direction,
	className = ''
}: {
	direction: 'left' | 'right';
	className?: string;
}) {
	return (
		<svg
			aria-hidden="true"
			viewBox="0 0 8 10"
			preserveAspectRatio="none"
			className={`${className} ${direction === 'right' ? 'rotate-180' : ''}`}
		>
			<path d="M0 5L8 0V10Z" fill="currentColor" />
		</svg>
	);
}
