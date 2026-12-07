'use client';

import { AnimatePresence, type HTMLMotionProps, motion } from 'motion/react';
import type { FocusEvent, KeyboardEvent, PointerEvent, ReactNode } from 'react';
import { useState } from 'react';

import { InkHatch } from '@/components/ornaments/strokes/ink-hatch';
import { InkOutline } from '@/components/ornaments/strokes/ink-outline';

const strokeAndHalfReveal =
	'polygon(0% 0%, 25.8% 0%, 21.9% 14%, 35.6% 14%, 11.7% 100%, 0% 100%)';
const fullReveal =
	'polygon(0% 0%, 100% 0%, 100% 50%, 100% 50%, 100% 100%, 0% 100%)';

/** An inked box button. The accented variant is a solid accent box that grows on press and springs back with a bounce; the plain variant is an outline that is hatched in its top-left corner on hover or keyboard focus and hatched over completely while pressed. */
export function FillButton({
	variant,
	children,
	onPointerDown,
	onPointerEnter,
	onPointerLeave,
	onFocus,
	onBlur,
	onKeyDown,
	onKeyUp,
	...props
}: Omit<HTMLMotionProps<'button'>, 'children'> & {
	variant: 'accented' | 'plain';
	children: ReactNode;
}) {
	const [isHovered, setIsHovered] = useState(false);
	const [isPressed, setIsPressed] = useState(false);
	const [spaceHeld, setSpaceHeld] = useState(false);
	const accented = variant === 'accented';

	function handlePointerDown(event: PointerEvent<HTMLButtonElement>) {
		onPointerDown?.(event);
		setIsPressed(true);
	}

	function handlePointerEnter(event: PointerEvent<HTMLButtonElement>) {
		onPointerEnter?.(event);
		setIsHovered(true);
	}

	function handlePointerLeave(event: PointerEvent<HTMLButtonElement>) {
		onPointerLeave?.(event);
		setIsHovered(false);
		setIsPressed(false);
	}

	function handleFocus(event: FocusEvent<HTMLButtonElement>) {
		onFocus?.(event);
		if (event.currentTarget.matches(':focus-visible')) setIsHovered(true);
	}

	function handleBlur(event: FocusEvent<HTMLButtonElement>) {
		onBlur?.(event);
		setIsHovered(false);
		setIsPressed(false);
	}

	function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
		onKeyDown?.(event);
		if (!event.repeat && (event.key === 'Enter' || event.key === ' '))
			setIsPressed(true);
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
			onPointerEnter={handlePointerEnter}
			onPointerLeave={handlePointerLeave}
			onFocus={handleFocus}
			onBlur={handleBlur}
			onKeyDown={handleKeyDown}
			onKeyUp={handleKeyUp}
			animate={{ scale: accented && spaceHeld ? 1.05 : 1 }}
			whileTap={accented && !props.disabled ? { scale: 1.05 } : undefined}
			transition={{ type: 'spring', stiffness: 600, damping: 26 }}
			className={`font-display disabled:faded-ink relative cursor-pointer px-5 py-2 text-lg ${accented ? 'text-accent' : ''}`}
		>
			<InkOutline filled={accented} />
			{!accented && (
				<AnimatePresence>
					{(isHovered || isPressed) && (
						<motion.span
							className="absolute inset-0"
							initial={{ clipPath: strokeAndHalfReveal }}
							animate={{
								clipPath: isPressed ? fullReveal : strokeAndHalfReveal
							}}
							exit={{ opacity: 0 }}
						>
							<InkHatch fadesOut={false} strokeDelay={0.03} />
						</motion.span>
					)}
				</AnimatePresence>
			)}
			<span
				className={`relative ${accented ? 'text-parchment' : 'parchment-text-outline'}`}
			>
				{children}
			</span>
		</motion.button>
	);
}
