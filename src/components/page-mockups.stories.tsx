import { Fragment, type ReactNode } from 'react';

import { AppHeader } from '@/components/app-header';
import { FillButton } from '@/components/fill-button';
import { InkCard } from '@/components/ink-card';
import { InkTable } from '@/components/ink-table';
import { TimelineGlyph } from '@/components/ornaments/timeline-glyph';
import { PaperCard } from '@/components/paper-card';
import { SlipButton } from '@/components/slip-button';
import { StampButton } from '@/components/stamp-button';

import preview from '../../.storybook/preview';

/**
 * Static mockups of whole pages, composed from the existing components with
 * made-up data. They show how the pieces look together before the pages are
 * wired to real data; nothing here is used by the app.
 */

type MockCard = { text: string; date?: string };

/** Mirrors the root layout: header, centred main column and footer. */
function PageShell({ children }: { children: ReactNode }) {
	return (
		<div className="flex min-h-screen flex-col">
			<AppHeader />
			<main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-6 pb-4 sm:px-6 sm:pt-10 sm:pb-16">
				{children}
			</main>
			<footer className="text-ink-muted self-end p-4 text-xs">
				Icons by Streamline, licensed CC BY 4.0
			</footer>
		</div>
	);
}

/** Stand-in for a card image until real Wikimedia images are stored. */
function ImagePlaceholder() {
	return (
		<div className="bg-paper text-rule flex aspect-[4/3] w-full items-center justify-center">
			<span className="icon-[streamline-freehand--calendar-date] size-10" />
		</div>
	);
}

function PlacedCard({
	card,
	highlighted
}: {
	card: MockCard;
	highlighted?: boolean;
}) {
	return (
		<li className={`w-40 shrink-0 ${highlighted ? 'text-accent' : ''}`}>
			<InkCard>
				<p className="text-2xl">{card.date}</p>
				<p className="font-sans text-base leading-snug">{card.text}</p>
			</InkCard>
		</li>
	);
}

function Gap({ label }: { label: string }) {
	return (
		<li className="flex shrink-0 items-center">
			<button
				type="button"
				aria-label={label}
				className="border-rule text-ink-muted hover:border-accent hover:text-accent font-display flex h-24 w-10 cursor-pointer items-center justify-center border-2 border-dashed text-2xl"
			>
				+
			</button>
		</li>
	);
}

/** A horizontal timeline; with `withGaps` a drop gap sits before, between and after the cards. */
function Timeline({
	cards,
	withGaps = false,
	highlightIndex
}: {
	cards: MockCard[];
	withGaps?: boolean;
	highlightIndex?: number;
}) {
	return (
		<div className="relative overflow-x-auto pb-4">
			<ol className="flex items-center gap-3">
				{withGaps && <Gap label="Place before the first card" />}
				{cards.map((card, index) => (
					<Fragment key={card.text}>
						<PlacedCard card={card} highlighted={index === highlightIndex} />
						{withGaps && <Gap label={`Place after ${card.text}`} />}
					</Fragment>
				))}
			</ol>
		</div>
	);
}

function StatusBar({ items }: { items: { label: string; value: string }[] }) {
	return (
		<dl className="font-display flex flex-wrap gap-x-8 gap-y-2">
			{items.map(item => (
				<div key={item.label} className="flex items-baseline gap-2">
					<dt className="text-ink-muted text-sm">{item.label}</dt>
					<dd className="text-xl">{item.value}</dd>
				</div>
			))}
		</dl>
	);
}

const placedCards: MockCard[] = [
	{ text: 'Great Pyramid of Giza is built', date: 'c. 2560 BC' },
	{ text: 'Gutenberg prints the Bible', date: '1455' },
	{ text: 'Storming of the Bastille', date: '1789' }
];

function TodayInProgress() {
	return (
		<PageShell>
			<div className="flex flex-col gap-8">
				<header className="flex flex-wrap items-end justify-between gap-4">
					<div>
						<p className="text-ink-muted font-display text-sm">
							Daily puzzle · 3 December
						</p>
						<h1 className="font-display text-4xl">Today&apos;s timeline</h1>
					</div>
					<StatusBar
						items={[
							{ label: 'Card', value: '4 / 8' },
							{ label: 'Mistakes', value: '1 / 3' },
							{ label: 'Streak', value: '2' }
						]}
					/>
				</header>

				<section aria-label="Your card" className="mx-auto w-full max-w-xs">
					<PaperCard raised>
						<ImagePlaceholder />
						<p className="font-display mt-4 text-xl">
							Apollo 11 lands on the Moon
						</p>
						<p className="text-ink-muted mt-1 text-sm">
							Drag it into a gap, or tap a gap.
						</p>
					</PaperCard>
				</section>

				<section aria-label="Timeline" className="flex flex-col gap-2">
					<div className="text-ink-muted flex items-center gap-2 text-sm">
						<TimelineGlyph className="h-3 w-5" /> Earlier → later
					</div>
					<Timeline cards={placedCards} withGaps highlightIndex={2} />
				</section>
			</div>
		</PageShell>
	);
}

const finishedCards: MockCard[] = [
	{ text: 'Great Pyramid of Giza is built', date: 'c. 2560 BC' },
	{ text: 'Gutenberg prints the Bible', date: '1455' },
	{ text: 'Storming of the Bastille', date: '1789' },
	{ text: 'Wright Flyer first flight', date: '1903' },
	{ text: 'Apollo 11 lands on the Moon', date: '1969' }
];

function TodayFinished() {
	return (
		<PageShell>
			<div className="flex flex-col gap-8">
				<div className="flex flex-col items-center gap-4 text-center">
					<StampButton aria-label="Puzzle solved">8/8</StampButton>
					<h1 className="font-display text-4xl">Well placed!</h1>
					<StatusBar
						items={[
							{ label: 'Moves', value: '9' },
							{ label: 'Mistakes', value: '1' },
							{ label: 'Best streak', value: '5' }
						]}
					/>
				</div>

				<section aria-label="Full timeline">
					<Timeline cards={finishedCards} />
				</section>

				<div className="grid gap-6 md:grid-cols-2">
					<PaperCard>
						<h2 className="font-display text-2xl">Did you know?</h2>
						<p className="mt-2">
							Only 41 % of players placed the Wright Flyer correctly on the
							first try.
						</p>
					</PaperCard>
					<PaperCard>
						<h2 className="font-display text-2xl">Next puzzle in</h2>
						<p className="font-display mt-2 text-4xl tabular-nums">07:42:13</p>
						<div className="mt-4 flex flex-wrap gap-4">
							<FillButton variant="accented">Save my result</FillButton>
							<FillButton variant="plain">Share</FillButton>
						</div>
					</PaperCard>
				</div>
			</div>
		</PageShell>
	);
}

function ProfilePage() {
	return (
		<PageShell>
			<div className="flex flex-col gap-8">
				<header className="flex flex-wrap items-end justify-between gap-4">
					<h1 className="font-display text-4xl">Ada&apos;s archive of days</h1>
					<SlipButton>Edit display name</SlipButton>
				</header>

				<ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
					{[
						{ label: 'Played', value: '27' },
						{ label: 'Day streak', value: '6' },
						{ label: 'Best streak', value: '11' },
						{ label: 'First-try rate', value: '78 %' }
					].map(stat => (
						<li key={stat.label}>
							<InkCard>
								<p className="text-3xl">{stat.value}</p>
								<p className="text-ink-muted font-sans text-sm">{stat.label}</p>
							</InkCard>
						</li>
					))}
				</ul>

				<PaperCard>
					<h2 className="font-display mb-4 text-2xl">History</h2>
					<InkTable
						columns={['Date', 'Puzzle', 'Moves', 'Mistakes']}
						rows={[
							['3 Dec', 'Daily', '9', '1'],
							['2 Dec', 'Daily', '8', '0'],
							['1 Dec', 'Archive · 14 Nov', '12', '3'],
							['30 Nov', 'Weekly · Civil War', '15', '2']
						]}
					/>
				</PaperCard>
			</div>
		</PageShell>
	);
}

const meta = preview.meta({
	title: 'Pages/Mockups',
	parameters: { layout: 'fullscreen' }
});

export const GameInProgress = meta.story({
	render: () => <TodayInProgress />,
	parameters: { nextjs: { navigation: { pathname: '/' } } }
});

export const EndScreen = meta.story({
	render: () => <TodayFinished />,
	parameters: { nextjs: { navigation: { pathname: '/' } } }
});

export const Profile = meta.story({
	render: () => <ProfilePage />,
	parameters: { nextjs: { navigation: { pathname: '/profile' } } }
});
