'use client';

import { AnimatePresence, motion } from 'motion/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

import { TearShade } from '@/components/ornaments/strokes/tear-shade';
import { Arrowhead } from '@/components/ornaments/symbols/arrowhead';
import { PointerTriangle } from '@/components/ornaments/symbols/pointer-triangle';
import { TimelineGlyph } from '@/components/ornaments/symbols/timeline-glyph';

const links = [
	{ href: '/', label: 'Today' },
	{ href: '/weekly', label: 'Weekly' },
	{ href: '/archive', label: 'Archive' },
	{ href: '/profile', label: 'Profile' }
];

function Wordmark() {
	return (
		<Link href="/" className="font-display flex items-center gap-2.5 text-xl">
			<TimelineGlyph className="h-3.5 w-6.5" />
			TimelineInsert
		</Link>
	);
}

/**
 * Marks the selected entry from below the timeline line, labelled as the present moment.
 * On arrival the triangle is painted from top to bottom and the label is then written from left to right;
 * on removal the whole marker dissolves.
 */
function SelectedMarker() {
	return (
		<motion.span
			aria-hidden="true"
			exit={{ opacity: 0, filter: 'blur(2px)' }}
			transition={{ duration: 0.35 }}
			className="font-display text-ink-muted absolute top-[calc(100%+5px)] left-1/2 flex -translate-x-1/2 flex-col items-center text-xs leading-none"
		>
			<motion.span
				initial={{ clipPath: 'inset(0 0 100% 0)' }}
				animate={{ clipPath: 'inset(0 0 0% 0)' }}
				transition={{ duration: 0.12, ease: 'easeOut' }}
				className="text-accent flex"
			>
				<PointerTriangle className="h-[7px] w-3" />
			</motion.span>
			<motion.span
				initial={{ clipPath: 'inset(0 100% 0 0)' }}
				animate={{ clipPath: 'inset(0 0% 0 0)' }}
				transition={{ delay: 0.12, duration: 0.22, ease: 'linear' }}
				className="mt-0.5 italic"
			>
				now
			</motion.span>
		</motion.span>
	);
}

/** Darkens the paper fibres along the torn notch in the sheet's right edge. */
function TornEdgeShade() {
	return (
		<TearShade className="absolute top-[calc(2rem-4px)] right-0 h-4 w-[62px] text-[rgb(90_58_25/0.55)]" />
	);
}

/** Draws the header's bottom edge as a timeline running from BC on the left to AD on the right. */
function TimelineRule() {
	return (
		<div
			aria-hidden="true"
			className="bg-rule font-display text-ink-muted absolute right-10 bottom-8 left-14 h-0.5 text-sm sm:left-10"
		>
			<Arrowhead
				direction="left"
				className="text-rule absolute top-1/2 right-full h-2.5 w-2 -translate-y-1/2"
			/>
			<span className="absolute top-1/2 right-[calc(100%+0.75rem)] -translate-y-1/2">
				BC
			</span>
			<span className="absolute top-1/2 left-[calc(100%+0.75rem)] -translate-y-1/2">
				AD
			</span>
			<Arrowhead
				direction="right"
				className="text-rule absolute top-1/2 left-full h-2.5 w-2 -translate-y-1/2"
			/>
		</div>
	);
}

export function AppHeader({ account }: { account?: ReactNode }) {
	const pathname = usePathname();
	const isActive = (href: string) =>
		href === '/'
			? pathname === href
			: pathname === href || pathname.startsWith(`${href}/`);

	return (
		<header className="drop-shadow-lift relative z-10 -mt-6 -ml-4 w-full origin-top -rotate-[0.6deg] sm:mx-auto sm:w-(--navbar-width)">
			<div className="bg-parchment worn-sheet relative bg-(image:--texture-paper-grain) pt-6 pb-8.5">
				<div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-8 pt-3 pr-4 pl-8 sm:px-6 lg:flex-nowrap lg:pt-0">
					<Wordmark />
					<nav className="order-last flex w-full gap-1 pt-2 pl-5 lg:order-none lg:w-auto lg:flex-1 lg:pt-0 lg:pl-0">
						{links.map(({ href, label }) => {
							const active = isActive(href);
							return (
								<Link
									key={href}
									href={href}
									aria-current={active ? 'page' : undefined}
									className={`relative px-3 py-2.5 text-base font-semibold whitespace-nowrap lg:py-4 ${
										active ? 'text-ink' : 'text-ink-muted hover:text-ink'
									}`}
								>
									{label}
									<span
										aria-hidden="true"
										className="bg-rule absolute -bottom-[5px] left-1/2 h-2 w-0.5 -translate-x-1/2"
									/>
									<AnimatePresence>
										{active && <SelectedMarker />}
									</AnimatePresence>
								</Link>
							);
						})}
					</nav>
					{account}
				</div>
				<TimelineRule />
				<TornEdgeShade />
			</div>
		</header>
	);
}
