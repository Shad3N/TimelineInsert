'use client';

import { useRouter } from 'next/navigation';
import { useActionState, useEffect, useTransition } from 'react';

import { generatePuzzleAction } from '@/admin/puzzles/actions';
import type { AdminPuzzleKind } from '@/admin/puzzles/dates';
import { FillButton } from '@/components/buttons/fill-button';
import { HatchSpinner } from '@/components/loading-spinner';
import { PaperCard } from '@/components/surfaces/paper-card';

export function PuzzleGenerateForm({
	kind,
	date,
	label,
	openGeneratedPuzzle = false,
	showPageLoading = false
}: {
	kind: AdminPuzzleKind;
	date: string;
	label: string;
	openGeneratedPuzzle?: boolean;
	showPageLoading?: boolean;
}) {
	const router = useRouter();
	const [state, action, isPending] = useActionState(generatePuzzleAction, {});
	const [isRoutePending, startTransition] = useTransition();
	const isLoading = isPending || isRoutePending;

	useEffect(() => {
		if (!state.puzzleId || state.generation === undefined) return;
		startTransition(() => router.refresh());
	}, [router, startTransition, state.generation, state.puzzleId]);

	return (
		<>
			<form
				action={action}
				className="flex flex-col items-start gap-1"
				aria-busy={isLoading}
			>
				<input type="hidden" name="kind" value={kind} />
				<input type="hidden" name="date" value={date} />
				<input
					type="hidden"
					name="openGeneratedPuzzle"
					value={openGeneratedPuzzle ? 'true' : 'false'}
				/>
				<FillButton type="submit" variant="plain" disabled={isLoading}>
					{isLoading ? 'Working…' : label}
				</FillButton>
				{state.error && (
					<span role="alert" className="text-accent max-w-60 text-xs">
						{state.error}
					</span>
				)}
			</form>
			{showPageLoading && isLoading && (
				<div
					aria-live="polite"
					aria-busy="true"
					className="bg-parchment/85 fixed inset-0 z-50 grid place-items-center p-6 backdrop-blur-sm"
				>
					<PaperCard raised>
						<div className="flex items-center gap-4">
							<HatchSpinner />
							<p className="font-display text-xl">Generating puzzle…</p>
						</div>
					</PaperCard>
				</div>
			)}
		</>
	);
}
