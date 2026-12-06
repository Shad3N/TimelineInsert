'use client';

import { motion } from 'motion/react';

import { StampSeal } from '@/components/ornaments/symbols/stamp-seal';

/** The seal pressed onto a slip: it slams down with an ink ring spreading from it, or sits there already when not animated. */
export function FinishStamp({ isAnimated }: { isAnimated: boolean }) {
	return (
		<motion.span
			aria-hidden="true"
			className="text-accent pointer-events-none absolute -right-[0.6em] -bottom-[1.4em] z-10 size-[4.5em]"
			initial={isAnimated ? { scale: 2.6, opacity: 0, rotate: -40 } : false}
			animate={{ scale: 1, opacity: 0.9, rotate: -14 }}
			transition={{ type: 'spring', stiffness: 420, damping: 20 }}
		>
			{isAnimated && (
				<motion.span
					className="absolute inset-0 rounded-full border-2 border-current"
					initial={{ scale: 1, opacity: 0.6 }}
					animate={{ scale: 2.2, opacity: 0 }}
					transition={{ delay: 0.15, duration: 0.7, ease: 'easeOut' }}
				/>
			)}
			<StampSeal className="size-full" />
		</motion.span>
	);
}
