/** Draws a slightly wobbly hand-inked dashed line in the current text colour along the bottom of its positioned parent, with a constant on-screen stroke width. */
export function InkUnderline() {
	return (
		<svg
			aria-hidden="true"
			viewBox="0 0 100 4"
			preserveAspectRatio="none"
			className="absolute inset-x-0 bottom-0 h-1 w-full overflow-visible"
		>
			<path
				d="M0 2.2 Q22 1.4 46 2 T100 1.8"
				fill="none"
				stroke="currentColor"
				strokeWidth={1.5}
				strokeLinecap="round"
				strokeDasharray="7 6"
				vectorEffect="non-scaling-stroke"
			/>
		</svg>
	);
}
