const poolWidth = 16;
const poolHeight = 6;
const poolBlobCentre = { x: 13, y: 3 };

/** Draws an icicle of ink in the current text colour, its round blob centred on the given point of the positioned parent and its thin end trailing back along the given direction in degrees. */
export function InkPool({
	left,
	top,
	angle,
	scale,
	className
}: {
	left: string;
	top: string;
	angle: number;
	scale: number;
	className?: string;
}) {
	const originX = poolBlobCentre.x * scale;
	const originY = poolBlobCentre.y * scale;

	return (
		<svg
			aria-hidden="true"
			viewBox={`0 0 ${poolWidth} ${poolHeight}`}
			style={{
				left,
				top,
				width: poolWidth * scale,
				height: poolHeight * scale,
				transform: `translate(${-originX}px, ${-originY}px) rotate(${angle}deg)`,
				transformOrigin: `${originX}px ${originY}px`
			}}
			className={`absolute ${className}`}
		>
			<path d="M0 3L13 0.8A2.2 2.2 0 0 1 13 5.2Z" fill="currentColor" />
		</svg>
	);
}
