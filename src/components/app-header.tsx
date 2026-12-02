'use client';

import { AnimatePresence, motion } from 'motion/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const links = [
	{ href: '/', label: 'Today' },
	{ href: '/weekly', label: 'Weekly' },
	{ href: '/archive', label: 'Archive' },
	{ href: '/profile', label: 'Profile' }
];

function Wordmark() {
	return (
		<Link href="/" className="font-display flex items-center gap-2.5 text-xl">
			<svg width="26" height="14" viewBox="0 0 26 14" aria-hidden="true">
				<path d="M0 7h26" stroke="currentColor" strokeWidth="1.5" />
				<path
					d="M2 3v8M13 1v12M24 3v8"
					stroke="currentColor"
					strokeWidth="1.5"
				/>
			</svg>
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
			<motion.svg
				width="12"
				height="7"
				viewBox="0 0 12 7"
				initial={{ clipPath: 'inset(0 0 100% 0)' }}
				animate={{ clipPath: 'inset(0 0 0% 0)' }}
				transition={{ duration: 0.12, ease: 'easeOut' }}
				className="fill-accent"
			>
				<path d="M6 0L12 7H0Z" />
			</motion.svg>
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
function TearShade() {
	return (
		<svg
			aria-hidden="true"
			width="62"
			height="16"
			viewBox="0 0 62 16"
			className="absolute top-[calc(2rem-4px)] right-0"
		>
			<polygon
				points="62 4 52 5 41 5.5 30 7 18 8.5 4 10 17 10.3 29 10.1 41 10.6 52 10.9 62 11.5"
				fill="none"
				stroke="rgb(90 58 25 / 0.55)"
				strokeWidth="1.5"
				strokeLinejoin="miter"
			/>
		</svg>
	);
}

/** Draws the header's bottom edge as a timeline running from BC on the left to AD on the right. */
function TimelineRule() {
	return (
		<div
			aria-hidden="true"
			className="bg-rule font-display text-ink-muted absolute right-10 bottom-8 left-14 h-0.5 text-sm sm:left-10"
		>
			<svg
				width="8"
				height="10"
				viewBox="0 0 8 10"
				className="fill-rule absolute top-1/2 right-full -translate-y-1/2"
			>
				<path d="M0 5L8 0V10Z" />
			</svg>
			<span className="absolute top-1/2 right-[calc(100%+0.75rem)] -translate-y-1/2">
				BC
			</span>
			<span className="absolute top-1/2 left-[calc(100%+0.75rem)] -translate-y-1/2">
				AD
			</span>
			<svg
				width="8"
				height="10"
				viewBox="0 0 8 10"
				className="fill-rule absolute top-1/2 left-full -translate-y-1/2"
			>
				<path d="M8 5L0 0V10Z" />
			</svg>
		</div>
	);
}

export function AppHeader() {
	const pathname = usePathname();
	const isActive = (href: string) =>
		href === '/'
			? pathname === href
			: pathname === href || pathname.startsWith(`${href}/`);

	return (
		<header className="drop-shadow-lift relative z-10 -mt-6 -ml-4 w-full max-w-6xl origin-top -rotate-[0.6deg] sm:mx-auto sm:w-[calc(100%-3rem)]">
			<div className="bg-parchment worn-sheet relative bg-[url('/textures/paper-grain.svg')] pt-6 pb-8.5">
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
				</div>
				<TimelineRule />
				<TearShade />
			</div>
		</header>
	);
}
