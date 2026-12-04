'use client';

import { type HTMLMotionProps, motion } from 'motion/react';
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react';
import { useState } from 'react';

import { InkHatch } from '@/components/ornaments/ink-hatch';
import { InkOutline } from '@/components/ornaments/ink-outline';

/** An inked box button. The accented variant is a solid accent box that grows on press and springs back with a bounce; the plain variant is an outline that is scribbled over with quick hatch strokes when pressed. */
export function FillButton({
	variant,
	children,
	onPointerDown,
	onKeyDown,
	onKeyUp,
	...props
}: Omit<HTMLMotionProps<'button'>, 'children'> & {
	variant: 'accented' | 'plain';
	children: ReactNode;
}) {
	const [hatching, setHatching] = useState(false);
	const [spaceHeld, setSpaceHeld] = useState(false);
	const accented = variant === 'accented';

	function handlePointerDown(event: PointerEvent<HTMLButtonElement>) {
		onPointerDown?.(event);
		setHatching(true);
	}

	function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
		onKeyDown?.(event);
		if (!event.repeat && (event.key === 'Enter' || event.key === ' '))
			setHatching(true);
		if (event.key === ' ') setSpaceHeld(true);
	}

	function handleKeyUp(event: KeyboardEvent<HTMLButtonElement>) {
		onKeyUp?.(event);
		if (event.key === ' ') setSpaceHeld(false);
	}

	return (
		<motion.button
			{...props}
			onPointerDown={handlePointerDown}
			onKeyDown={handleKeyDown}
			onKeyUp={handleKeyUp}
			animate={{ scale: accented && spaceHeld ? 1.05 : 1 }}
			whileTap={accented && !props.disabled ? { scale: 1.05 } : undefined}
			transition={{ type: 'spring', stiffness: 600, damping: 26 }}
			className={`font-display disabled:faded-ink relative cursor-pointer px-5 py-2 text-lg ${accented ? 'text-accent' : ''}`}
		>
			<InkOutline filled={accented} />
			{!accented && hatching && (
				<span className="absolute inset-0 overflow-hidden">
					<InkHatch onComplete={() => setHatching(false)} />
				</span>
			)}
			<span className={`relative ${accented ? 'text-parchment' : ''}`}>
				{children}
			</span>
		</motion.button>
	);
}
