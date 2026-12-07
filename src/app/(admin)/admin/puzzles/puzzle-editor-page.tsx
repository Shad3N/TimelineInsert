import { io } from 'next/cache';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

import { canEditPuzzle, dateString } from '@/admin/puzzles/dates';
import {
	getPuzzleEditorData,
	type PuzzleEditorData
} from '@/admin/puzzles/queries';
import { PaperCard } from '@/components/surfaces/paper-card';
import { database } from '@/database/client';
import { dateComparisonModeForCards } from '@/game/rules';

import { PuzzleEditorForm } from './puzzle-editor-form';

type PuzzleEditorPageProps = {
	params: PageProps<'/admin/puzzles/[id]'>['params'];
};

type Puzzle = NonNullable<PuzzleEditorData['puzzle']>;

async function PuzzleEditorPageContent({ params }: PuzzleEditorPageProps) {
	await io();

	const { id } = await params;
	const editor = await getPuzzleEditorData(database, id);
	if (!editor?.puzzle) notFound();

	const now = new Date();
	const editable = canEditPuzzle(editor.puzzle, now);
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
	puzzle: Puzzle;
	editable: boolean;
}) {
	const heading = editable ? 'Edit puzzle' : 'Puzzle details';
	const comparisonMode = dateComparisonModeForCards(editor.selectedCards);
	const editorKey = JSON.stringify({
		id: puzzle.id,
		updatedAt: puzzle.updatedAt.getTime(),
		themeId: puzzle.themeId,
		themeLabel: puzzle.themeLabel,
		era: puzzle.era,
		difficulty: puzzle.difficulty,
		selectedCards: editor.selectedCards
	});

	return (
		<div className="flex flex-col gap-6">
			<header className="flex flex-col gap-2">
				<h1 className="font-display text-4xl">{heading}</h1>
				<p className="text-ink-muted">
					{kind === 'daily' ? 'Daily puzzle' : 'Weekly challenge'} · {date} UTC
					· {puzzle.status}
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
							puzzleId={puzzle.id}
							themeId={puzzle.themeId}
							kind={kind}
							date={date}
							selectedCards={editor.selectedCards}
							candidates={editor.candidates}
						/>
					) : (
						<div className="flex flex-col gap-4">
							<div>
								<h2 className="font-display text-2xl">{puzzle.themeLabel}</h2>
								<p className="text-ink-muted">
									{puzzle.era} · {puzzle.difficulty} ·{' '}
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
