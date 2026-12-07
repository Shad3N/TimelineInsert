import type { Metadata } from 'next';
import { io } from 'next/cache';
import Link from 'next/link';
import { Suspense } from 'react';

import {
	listPuzzleSchedule,
	type PuzzleScheduleEntry
} from '@/admin/puzzles/queries';
import { InkTable } from '@/components/surfaces/ink-table';
import { PaperCard } from '@/components/surfaces/paper-card';
import { database } from '@/database/client';

import { PuzzleGenerateForm } from './puzzle-generate-form';
import { PuzzlePublishForm } from './puzzle-publish-form';

export const metadata: Metadata = { title: 'Puzzle admin' };

function PuzzleScheduleSkeleton() {
	return (
		<div className="flex flex-col gap-8">
			<PaperCard>
				<p className="text-ink-muted">Loading puzzle schedule…</p>
			</PaperCard>
		</div>
	);
}

function formatUtcDate(date: Date, options: Intl.DateTimeFormatOptions) {
	return new Intl.DateTimeFormat('en-US', {
		...options,
		timeZone: 'UTC'
	}).format(date);
}

function ScheduleSection({
	title,
	entries,
	now
}: {
	title: string;
	entries: PuzzleScheduleEntry[];
	now: Date;
}) {
	return (
		<section className="flex flex-col gap-3">
			<h2 className="font-display text-2xl">{title}</h2>
			<PaperCard>
				<InkTable
					columns={['Opens (UTC)', 'Puzzle', 'Cards', 'Actions']}
					rows={entries.map(entry => {
						const editable = entry.id
							? entry.status !== 'published'
								? entry.closesAt > now
								: entry.opensAt > now
							: entry.closesAt > now;
						const puzzleName = entry.themeLabel ?? 'No puzzle';
						const date = formatUtcDate(entry.opensAt, {
							weekday: 'short',
							year: 'numeric',
							month: 'short',
							day: 'numeric'
						});
						const status =
							entry.status === 'draft'
								? 'Draft'
								: entry.status === 'published'
									? 'Published'
									: entry.status === 'scheduled'
										? 'Scheduled'
										: null;

						return [
							<span key="date" className="whitespace-nowrap">
								{date}
							</span>,
							<span key="puzzle" className="flex flex-col gap-1">
								<span>{puzzleName}</span>
								<span className="flex flex-wrap items-center gap-2">
									{status ? (
										<span
											className={`font-display w-fit border px-2 py-0.5 text-xs tracking-wide uppercase ${entry.status === 'published' ? 'border-ink bg-ink text-parchment' : 'border-accent bg-accent/10 text-accent'}`}
										>
											{status}
										</span>
									) : (
										<span className="text-ink-muted text-sm">Not created</span>
									)}
									{entry.era && (
										<span className="text-ink-muted text-sm">{entry.era}</span>
									)}
								</span>
							</span>,
							entry.id ? entry.cardCount : '—',
							<div key="actions" className="flex flex-wrap items-center gap-3">
								{entry.id ? (
									editable ? (
										<>
											<Link
												href={`/admin/puzzles/${entry.id}`}
												className="text-accent underline underline-offset-2"
											>
												Edit
											</Link>
											{entry.status !== null &&
												entry.status !== 'published' && (
													<PuzzlePublishForm puzzleId={entry.id} />
												)}
										</>
									) : (
										<span className="text-ink-muted">Frozen</span>
									)
								) : editable ? (
									<>
										<PuzzleGenerateForm
											kind={entry.kind}
											date={entry.date}
											label="Generate"
											openGeneratedPuzzle
										/>
										<Link
											href={`/admin/puzzles/new?kind=${entry.kind}&date=${entry.date}`}
											className="text-accent underline underline-offset-2"
										>
											Build manually
										</Link>
									</>
								) : (
									<span className="text-ink-muted">Closed date</span>
								)}
							</div>
						];
					})}
				/>
			</PaperCard>
		</section>
	);
}

async function PuzzleSchedule() {
	await io();
	const now = new Date();
	const schedule = await listPuzzleSchedule(database, now);

	return (
		<div className="flex flex-col gap-6">
			<p className="text-ink-muted text-sm">
				Showing daily dates through{' '}
				{formatUtcDate(schedule.daily.at(-1)?.opensAt ?? now, {
					year: 'numeric',
					month: 'long',
					day: 'numeric'
				})}
				. Weekly challenges open on Sunday.
			</p>
			<ScheduleSection
				title="Daily puzzles"
				entries={schedule.daily}
				now={now}
			/>
			<ScheduleSection
				title="Weekly challenges"
				entries={schedule.weekly}
				now={now}
			/>
		</div>
	);
}

export default function PuzzlesPage() {
	return (
		<div className="flex flex-col gap-8">
			<header className="flex flex-col gap-2">
				<h1 className="font-display text-4xl">Puzzle schedule</h1>
				<p className="text-ink-muted">
					Generate or hand-build puzzles as drafts, then publish when ready.
					Published puzzles open at midnight UTC and become read-only when their
					date opens.
				</p>
			</header>
			<Suspense fallback={<PuzzleScheduleSkeleton />}>
				<PuzzleSchedule />
			</Suspense>
			<Link
				href="/admin/cards"
				className="text-accent w-fit underline underline-offset-2"
			>
				Manage the card bank
			</Link>
		</div>
	);
}
