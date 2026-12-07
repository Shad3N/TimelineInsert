'use client';

import { useActionState } from 'react';

import { publishPuzzleAction } from '@/admin/puzzles/actions';
import { FillButton } from '@/components/buttons/fill-button';
import type { UUID } from '@/types';

export function PuzzlePublishForm({ puzzleId }: { puzzleId: UUID }) {
	const [state, action, isPending] = useActionState(publishPuzzleAction, {});

	return (
		<form action={action} className="flex flex-col items-start gap-1">
			<input type="hidden" name="puzzleId" value={puzzleId} />
			<FillButton type="submit" variant="accented" disabled={isPending}>
				{isPending ? 'Publishing…' : 'Publish'}
			</FillButton>
			{state.error && (
				<span role="alert" className="text-accent max-w-60 text-xs">
					{state.error}
				</span>
			)}
		</form>
	);
}
