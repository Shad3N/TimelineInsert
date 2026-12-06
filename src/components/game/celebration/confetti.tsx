'use client';

import { motion } from 'motion/react';

const paperColors = [
	'var(--color-accent)',
	'var(--color-ink)',
	'var(--color-stitch-ochre)',
	'var(--color-stitch-green)',
	'var(--color-stitch-blue)'
];

export type ConfettiPiece = {
	id: number;
	x: number;
	y: number;
	width: number;
	height: number;
	color: string;
	driftX: number;
	rise: number;
	fall: number;
	spin: number;
	duration: number;
};

let nextPieceId = 0;

const randomBetween = (minimum: number, maximum: number) =>
	minimum + Math.random() * (maximum - minimum);

/** Creates `count` paper strips thrown from the viewport point (`x`, `y`) sideways towards `direction` (1 right, -1 left) and up, sized in root font units. */
export function createConfettiPieces({
	x,
	y,
	direction,
	count
}: {
	x: number;
	y: number;
	direction: 1 | -1;
	count: number;
}): ConfettiPiece[] {
	const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
	return Array.from({ length: count }, () => ({
		id: nextPieceId++,
		x,
		y,
		width: randomBetween(0.3, 0.5) * rem,
		height: randomBetween(0.6, 1) * rem,
		color: paperColors[Math.floor(Math.random() * paperColors.length)]!,
		driftX: direction * randomBetween(2, 14) * rem,
		rise: randomBetween(5, 13) * rem,
		fall: randomBetween(6, 14) * rem,
		spin: randomBetween(-1, 1) * 900,
		duration: randomBetween(1.4, 2.2)
	}));
}

/** Paper strips tumbling up and falling back down over the page, removed one by one as each lands; it never takes pointer input. */
export function Confetti({
	pieces,
	onPieceDone
}: {
	pieces: ConfettiPiece[];
	onPieceDone: (id: number) => void;
}) {
	return (
		<div aria-hidden="true" className="pointer-events-none fixed inset-0 z-30">
			{pieces.map(piece => (
				<motion.span
					key={piece.id}
					className="absolute rounded-[1px]"
					style={{
						left: piece.x,
						top: piece.y,
						width: piece.width,
						height: piece.height,
						backgroundColor: piece.color
					}}
					initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
					animate={{
						x: piece.driftX,
						y: [0, -piece.rise, piece.fall],
						rotate: piece.spin,
						opacity: [1, 1, 0]
					}}
					transition={{
						x: { duration: piece.duration, ease: 'easeOut' },
						y: {
							duration: piece.duration,
							times: [0, 0.35, 1],
							ease: ['easeOut', 'easeIn']
						},
						rotate: { duration: piece.duration, ease: 'linear' },
						opacity: { duration: piece.duration, times: [0, 0.7, 1] }
					}}
					onAnimationComplete={() => onPieceDone(piece.id)}
				/>
			))}
		</div>
	);
}
