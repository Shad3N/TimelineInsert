'use client';

import { motion } from 'motion/react';
import { type ComponentProps, useState } from 'react';

import { StampSeal } from '@/components/ornaments/symbols/stamp-seal';

/** One press of the stamp: where it landed inside the button, in pixels, and its turn in degrees. */
type StampImpression = { x: number; y: number; rotation: number };

/** Prints the TimelineInsert seal, an initial T above the timeline glyph inside a ring, and fades it away. */
function StampMark({ x, y, rotation }: StampImpression) {
	return (
		<motion.span
			style={{ left: x, top: y, rotate: rotation }}
			initial={{ opacity: 0.85 }}
			animate={{ opacity: 0 }}
			transition={{ delay: 0.4, duration: 1.2, ease: 'easeIn' }}
			className="text-ink pointer-events-none absolute -mt-9 -ml-9 size-18 mix-blend-multiply"
		>
			<StampSeal className="size-full" />
		</motion.span>
	);
}

export function StampButton({
	children,
	onClick,
	...props
}: ComponentProps<'button'>) {
	const [impressions, setImpressions] = useState<StampImpression[]>([]);

	return (
		<button
			{...props}
			onPointerMove={event => {
				const bounds = event.currentTarget.getBoundingClientRect();
				event.currentTarget.style.setProperty(
					'--cursor-x',
					`${event.clientX - bounds.left}px`
				);
				event.currentTarget.style.setProperty(
					'--cursor-y',
					`${event.clientY - bounds.top}px`
				);
			}}
			onClick={event => {
				const bounds = event.currentTarget.getBoundingClientRect();
				const isKeyboardPress = event.detail === 0;
				setImpressions(previous => [
					...previous,
					{
						x: isKeyboardPress ? bounds.width / 2 : event.clientX - bounds.left,
						y: isKeyboardPress ? bounds.height / 2 : event.clientY - bounds.top,
						rotation: ((previous.length * 37) % 50) - 25
					}
				]);
				onClick?.(event);
			}}
			className="group border-accent font-display text-accent disabled:faded-ink relative flex size-16 cursor-pointer items-center justify-center rounded-full border-2 border-dotted text-lg [--cursor-x:50%] [--cursor-y:50%]"
		>
			{children}
			<span
				aria-hidden="true"
				className="pointer-events-none absolute top-(--cursor-y) left-(--cursor-x) size-20 -translate-1/2 rounded-full bg-[radial-gradient(circle,rgb(20_14_8)_35%,transparent_70%)] opacity-0 transition-opacity duration-150 group-[:enabled:active]:opacity-90 group-[:enabled:hover]:opacity-30"
			/>
			{impressions.map((impression, index) => (
				<StampMark key={index} {...impression} />
			))}
		</button>
	);
}
