import { InkPool } from '@/components/ornaments/strokes/ink-pool';

/** Where each pen stroke of the outline ends, at the path's corners, with the stroke's direction in degrees. */
const inkPools = [
	{ left: '99.4%', top: '0.7%', angle: 0 },
	{ left: '99.4%', top: '99.3%', angle: 90 },
	{ left: '0.6%', top: '99.4%', angle: 180 },
	{ left: '0.6%', top: '0.9%', angle: 270 }
];

/** Draws a hand-inked rectangle in the current text colour around its positioned parent, with a constant on-screen stroke width and ink pools at the corners; when filled, the interior is solid in that colour. When dotted, the stroke becomes a row of round dots and the pools are omitted. */
export function InkOutline({
	strokeWidth = 1.5,
	poolScale = 1,
	dotted = false,
	filled = false
}: {
	strokeWidth?: number;
	poolScale?: number;
	dotted?: boolean;
	filled?: boolean;
}) {
	return (
		<>
			<svg
				aria-hidden="true"
				viewBox="0 0 100 100"
				preserveAspectRatio="none"
				className="pointer-events-none absolute inset-0 size-full overflow-visible"
			>
				<path
					d="M0.6 0.9 Q35 0.5 68 0.8 T99.4 0.7 Q99.7 36 99.3 66 T99.4 99.3 Q62 99.6 31 99.3 T0.6 99.4 Q0.4 64 0.7 33 T0.6 0.9"
					fill={filled ? 'currentColor' : 'transparent'}
					stroke="currentColor"
					strokeWidth={strokeWidth}
					strokeLinejoin="round"
					strokeLinecap={dotted ? 'round' : undefined}
					strokeDasharray={dotted ? '0 4' : undefined}
					vectorEffect="non-scaling-stroke"
				/>
			</svg>
			{!dotted &&
				inkPools.map(pool => (
					<InkPool key={pool.angle} {...pool} scale={poolScale} />
				))}
		</>
	);
}
