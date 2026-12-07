const wobbles = [
	'M0 2.2 Q22 1.4 46 2 T100 1.8',
	'M0 1.8 Q30 2.6 58 2 T100 2.3',
	'M0 2 Q18 2.5 40 1.7 T100 2'
];

/** Draws a slightly wobbly solid hand-inked line in the current text colour along the bottom edge (or right edge when vertical) of its positioned parent, with a constant on-screen stroke width. The wobble is picked by variant so neighbouring lines differ. */
export function InkRule({
	vertical = false,
	variant = 0,
	strokeWidth = 1.5
}: {
	vertical?: boolean;
	variant?: number;
	strokeWidth?: number;
}) {
	return (
		<svg
			aria-hidden="true"
			viewBox={vertical ? '0 0 4 100' : '0 0 100 4'}
			preserveAspectRatio="none"
			className={`pointer-events-none absolute overflow-visible ${vertical ? 'inset-y-0 right-0 h-full w-1' : 'inset-x-0 bottom-0 h-1 w-full'}`}
		>
			<path
				d={wobbles[variant % wobbles.length]}
				transform={vertical ? 'matrix(0 1 1 0 0 0)' : undefined}
				fill="none"
				stroke="currentColor"
				strokeWidth={strokeWidth}
				strokeLinecap="round"
				vectorEffect="non-scaling-stroke"
			/>
		</svg>
	);
}
