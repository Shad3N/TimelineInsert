import { PuzzleEditorPage as SharedPuzzleEditorPage } from '../puzzle-editor-page';

export default function PuzzleEditorPage({
	params
}: PageProps<'/admin/puzzles/[id]'>) {
	return <SharedPuzzleEditorPage params={params} />;
}
