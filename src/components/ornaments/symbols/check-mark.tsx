import { motion } from 'motion/react';

/** Draws a check mark in the current text colour that strokes itself in while drawn and retracts otherwise. */
export function CheckMark({
	isDrawn,
	className
}: {
	isDrawn: boolean;
	className?: string;
}) {
	return (
		<svg aria-hidden="true" viewBox="0 0 24 24" className={className}>
			<motion.path
				d="M5 12.5L10 17L19 5"
				fill="none"
				stroke="currentColor"
				strokeWidth="2.5"
				strokeLinecap="round"
				strokeLinejoin="round"
				initial={false}
				animate={{ pathLength: isDrawn ? 1 : 0 }}
				transition={{ duration: 0.25, ease: 'easeOut' }}
			/>
		</svg>
	);
}
