'use client';

import { useActionState } from 'react';

import { createEmptyPuzzleDraftAction } from '@/admin/puzzles/actions';
import type { AdminPuzzleKind } from '@/admin/puzzles/dates';
import { FillButton } from '@/components/buttons/fill-button';

export function PuzzleCreateDraftForm({
	kind,
	date
}: {
	kind: AdminPuzzleKind;
	date: string;
}) {
	const [state, action, isPending] = useActionState(
		createEmptyPuzzleDraftAction,
		{}
	);

	return (
		<form action={action} className="flex flex-col items-start gap-1">
			<input type="hidden" name="kind" value={kind} />
			<input type="hidden" name="date" value={date} />
			<FillButton type="submit" variant="plain" disabled={isPending}>
				{isPending ? 'Working…' : 'Build manually'}
			</FillButton>
			{state.error && (
				<span role="alert" className="text-accent max-w-60 text-xs">
					{state.error}
				</span>
			)}
		</form>
	);
}
