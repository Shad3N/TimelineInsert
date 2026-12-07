import { io } from 'next/cache';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { z } from 'zod';

import {
	dateString,
	puzzleKinds,
	puzzleWindowForDate
} from '@/admin/puzzles/dates';
import {
	getPuzzleEditorData,
	type PuzzleEditorData
} from '@/admin/puzzles/queries';
import { PaperCard } from '@/components/surfaces/paper-card';
import { database } from '@/database/client';
import { dateComparisonModeForCards } from '@/game/rules';

import { PuzzleEditorForm } from './puzzle-editor-form';

type PuzzleEditorPageProps =
	| {
			mode: 'new';
			searchParams: PageProps<'/admin/puzzles/new'>['searchParams'];
	  }
	| {
			mode: 'edit';
			params: PageProps<'/admin/puzzles/[id]'>['params'];
	  };

type Puzzle = NonNullable<PuzzleEditorData['puzzle']>;

async function PuzzleEditorPageContent(props: PuzzleEditorPageProps) {
	await io();

	if (props.mode === 'new') {
		const params = await props.searchParams;
		const parsed = z
			.object({ kind: z.enum(puzzleKinds), date: z.string() })
			.safeParse({
				kind: Array.isArray(params['kind'])
					? params['kind'][0]
					: params['kind'],
				date: Array.isArray(params['date']) ? params['date'][0] : params['date']
			});
		if (!parsed.success) notFound();

		let window: ReturnType<typeof puzzleWindowForDate>;
		try {
			window = puzzleWindowForDate(parsed.data.kind, parsed.data.date);
		} catch {
			notFound();
		}
		if (window.closesAt <= new Date()) notFound();

		const editor = await getPuzzleEditorData(database);
		if (!editor) throw new Error('Could not load the card bank.');

		return (
			<PuzzleEditorView
				kind={window.kind}
				date={window.date}
				editor={editor}
				editable
			/>
		);
	}

	const { id } = await props.params;
	const editor = await getPuzzleEditorData(database, id);
	if (!editor?.puzzle) notFound();

	const now = new Date();
	const editable =
		editor.puzzle.status === 'draft'
			? editor.puzzle.closesAt > now
			: editor.puzzle.opensAt > now;
	return (
		<PuzzleEditorView
			kind={editor.puzzle.kind}
			date={dateString(editor.puzzle.opensAt)}
			editor={editor}
			puzzle={editor.puzzle}
			editable={editable}
		/>
	);
}

function PuzzleEditorView({
	kind,
	date,
	editor,
	puzzle,
	editable
}: {
	kind: Puzzle['kind'];
	date: string;
	editor: PuzzleEditorData;
	puzzle?: Puzzle;
	editable: boolean;
}) {
	const heading = puzzle
		? editable
			? 'Edit puzzle'
			: 'Puzzle details'
		: 'Build a puzzle';
	const comparisonMode = dateComparisonModeForCards(editor.selectedCards);
	const editorKey = puzzle
		? JSON.stringify({
				id: puzzle.id,
				updatedAt: puzzle.updatedAt.getTime(),
				themeId: puzzle.themeId,
				themeLabel: puzzle.themeLabel,
				era: puzzle.era,
				difficulty: puzzle.difficulty,
				selectedCards: editor.selectedCards
			})
		: 'new';

	return (
		<div className="flex flex-col gap-6">
			<header className="flex flex-col gap-2">
				<h1 className="font-display text-4xl">{heading}</h1>
				<p className="text-ink-muted">
					{kind === 'daily' ? 'Daily puzzle' : 'Weekly challenge'} · {date} UTC
					{puzzle ? ` · ${puzzle.status}` : ''}
				</p>
				<Link
					href="/admin/puzzles"
					className="text-accent w-fit underline underline-offset-2"
				>
					Back to schedule
				</Link>
			</header>
			<div
				className={
					editable
						? 'lg:relative lg:left-1/2 lg:w-[min(72rem,calc(100vw_-_3rem))] lg:-translate-x-1/2'
						: undefined
				}
			>
				<PaperCard>
					{editable ? (
						<PuzzleEditorForm
							key={editorKey}
							{...(puzzle
								? { puzzleId: puzzle.id, themeId: puzzle.themeId }
								: {})}
							kind={kind}
							date={date}
							selectedCards={editor.selectedCards}
							candidates={editor.candidates}
						/>
					) : (
						<div className="flex flex-col gap-4">
							<div>
								<h2 className="font-display text-2xl">{puzzle?.themeLabel}</h2>
								<p className="text-ink-muted">
									{puzzle?.era} · {puzzle?.difficulty} ·{' '}
									{comparisonMode === 'year' ? 'year only' : 'full dates'}
								</p>
							</div>
							<ol className="list-inside list-decimal">
								{editor.selectedCards.map(card => (
									<li key={card.id}>{card.title}</li>
								))}
							</ol>
							<p className="text-ink-muted text-sm">
								This puzzle is frozen because its opening date has arrived.
							</p>
						</div>
					)}
				</PaperCard>
			</div>
		</div>
	);
}

export function PuzzleEditorPage(props: PuzzleEditorPageProps) {
	return (
		<Suspense
			fallback={
				<PaperCard>
					<p className="text-ink-muted">Loading puzzle editor…</p>
				</PaperCard>
			}
		>
			<PuzzleEditorPageContent {...props} />
		</Suspense>
	);
}
