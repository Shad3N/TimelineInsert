import { PuzzleEditorPage as SharedPuzzleEditorPage } from '../puzzle-editor-page';

export default function NewPuzzlePage({
	searchParams
}: PageProps<'/admin/puzzles/new'>) {
	return <SharedPuzzleEditorPage mode="new" searchParams={searchParams} />;
}
