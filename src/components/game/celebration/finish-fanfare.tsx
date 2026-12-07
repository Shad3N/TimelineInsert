'use client';

import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

import {
	Confetti,
	type ConfettiPiece,
	createConfettiPieces
} from '@/components/game/celebration/confetti';
import { HeraldTrumpet } from '@/components/ornaments/symbols/herald-trumpet';

const enterEnd = 0.4;
const exitStart = 2.1;
const total = 2.5;
const swellAttack = 0.06;
const hiddenShift = '-100%';
const peekShift = '-60%';

/** The fanfare rhythm: when each note starts, how long it is held and how many paper strips each bell throws. */
const notes = [
	{ at: 0.5, length: 0.18, confettiCount: 6 },
	{ at: 0.8, length: 0.18, confettiCount: 6 },
	{ at: 1.1, length: 0.18, confettiCount: 6 },
	{ at: 1.4, length: 0.6, confettiCount: 18 }
];

const timeline = {
	enter: [0, enterEnd, exitStart, total].map(time => time / total),
	notes: [
		0,
		...notes.flatMap(({ at, length }) => [at, at + swellAttack, at + length]),
		total
	].map(time => time / total)
};

/** Keyframes that sit at `rest` and reach `peak` for the attack of every note. */
const swell = <Value,>(rest: Value, peak: Value) => [
	rest,
	...notes.flatMap(() => [rest, peak, rest]),
	rest
];

/** A trumpet at one side of the layer: it slides out until its bell and banner peek past the side's anchor line, swells with each note and slides back; the left one is the right one mirrored on wide screens and the reverse on narrow ones, where the bells point inward from the screen edges. */
function Trumpet({
	side,
	onFinished
}: {
	side: 'left' | 'right';
	onFinished: () => void;
}) {
	return (
		<div
			className={`absolute top-[calc(50%-var(--card-unit)*1.1)] size-0 ${side === 'left' ? 'left-(--gutter) min-[1080px]:-scale-x-100' : 'right-(--gutter) -scale-x-100 min-[1080px]:scale-x-100'}`}
		>
			<motion.div
				className="text-ink absolute left-0 w-[calc(var(--card-unit)*1.8)] origin-[100%_28%] -translate-y-[28%] -rotate-[28deg]"
				initial={{ x: hiddenShift }}
				animate={{ x: [hiddenShift, peekShift, peekShift, hiddenShift] }}
				transition={{
					duration: total,
					times: timeline.enter,
					ease: 'easeInOut'
				}}
				onAnimationComplete={onFinished}
			>
				<motion.div
					className="relative origin-[100%_28%]"
					animate={{ scale: swell(1, 1.22), x: swell('0%', '-5%') }}
					transition={{
						duration: total,
						times: timeline.notes,
						ease: 'easeOut'
					}}
				>
					<HeraldTrumpet className="drop-shadow-lift w-full" />
					<span
						data-bell={side}
						className="absolute top-[28%] right-0 size-0"
					/>
				</motion.div>
			</motion.div>
		</div>
	);
}

/** Two herald trumpets blow the fanfare rhythm, throwing confetti from their bells with each note, then withdraw. They come out from behind the cloth's edges on wide screens and from the screen edges on narrow ones. The confetti keeps falling until it lands. */
export function FinishFanfare() {
	const trumpetLayer = useRef<HTMLDivElement>(null);
	const [pieces, setPieces] = useState<ConfettiPiece[]>([]);
	const [isBlowing, setIsBlowing] = useState(true);

	useEffect(() => {
		const timeouts = notes.map(({ at, confettiCount }) =>
			setTimeout(
				() => {
					const bells =
						trumpetLayer.current?.querySelectorAll<HTMLElement>(
							'[data-bell]'
						) ?? [];
					const thrown = [...bells].flatMap(bell => {
						const { left, top } = bell.getBoundingClientRect();
						return createConfettiPieces({
							x: left,
							y: top,
							direction: bell.dataset['bell'] === 'left' ? 1 : -1,
							count: confettiCount
						});
					});
					setPieces(current => [...current, ...thrown]);
				},
				(at + swellAttack) * 1000
			)
		);
		return () => timeouts.forEach(clearTimeout);
	}, []);

	return (
		<>
			{isBlowing && (
				<div
					ref={trumpetLayer}
					aria-hidden="true"
					className="pointer-events-none absolute -inset-x-(--gutter) inset-y-0 z-10 overflow-x-clip [--gutter:calc((100vw_-_var(--cloth-width))_/_2)] min-[1080px]:-z-10 min-[1080px]:[--gutter:max(0px,calc((100vw_-_var(--cloth-width))_/_2_-_1rem))]"
				>
					<Trumpet side="left" onFinished={() => setIsBlowing(false)} />
					<Trumpet side="right" onFinished={() => setIsBlowing(false)} />
				</div>
			)}
			<Confetti
				pieces={pieces}
				onPieceDone={id =>
					setPieces(current => current.filter(piece => piece.id !== id))
				}
			/>
		</>
	);
}
