import { FillButton } from '@/components/buttons/fill-button';
import { SlipButton } from '@/components/buttons/slip-button';
import { StampButton } from '@/components/buttons/stamp-button';
import { InkCard } from '@/components/surfaces/ink-card';
import { InkTable } from '@/components/surfaces/ink-table';
import { PaperCard } from '@/components/surfaces/paper-card';

import { PageShell } from '../../.storybook/page-shell';
import preview from '../../.storybook/preview';

/**
 * Static mockups of whole pages, composed from the existing components with
 * made-up data. They show how the pieces look together before the pages are
 * wired to real data; nothing here is used by the app.
 */

type MockCard = { text: string; date?: string };

function PlacedCard({ card }: { card: MockCard }) {
	return (
		<li className="w-40 shrink-0">
			<InkCard>
				<p className="text-2xl">{card.date}</p>
				<p className="font-sans text-base leading-snug">{card.text}</p>
			</InkCard>
		</li>
	);
}

/** A horizontal row of the cards in time order. */
function Timeline({ cards }: { cards: MockCard[] }) {
	return (
		<div className="relative overflow-x-auto pb-4">
			<ol className="flex items-center gap-3">
				{cards.map(card => (
					<PlacedCard key={card.text} card={card} />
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

export const EndScreen = meta.story({
	render: () => <TodayFinished />,
	parameters: { nextjs: { navigation: { pathname: '/' } } }
});

export const Profile = meta.story({
	render: () => <ProfilePage />,
	parameters: { nextjs: { navigation: { pathname: '/profile' } } }
});
