'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

import { requireAdmin } from '@/auth/authorization';
import { database } from '@/database/client';
import type { UUID } from '@/types';

import { puzzleKinds } from './dates';
import {
	createEmptyPuzzleDraftOperation,
	generatePuzzleOperation,
	PuzzleValidationError,
	publishPuzzleOperation,
	savePuzzleOperation
} from './operations';

export type PuzzleActionState = {
	error?: string;
	puzzleId?: string;
	generation?: number;
};

function formString(data: FormData, key: string): string {
	const value = data.get(key);
	return typeof value === 'string' ? value : '';
}

export async function generatePuzzleAction(
	previousState: PuzzleActionState,
	formData: FormData
): Promise<PuzzleActionState> {
	await requireAdmin();
	const parsed = z
		.object({ kind: z.enum(puzzleKinds), date: z.string() })
		.safeParse({
			kind: formString(formData, 'kind'),
			date: formString(formData, 'date')
		});
	if (!parsed.success) return { error: 'Choose a valid puzzle date and type.' };

	let result: Awaited<ReturnType<typeof generatePuzzleOperation>>;
	try {
		result = await generatePuzzleOperation(
			database,
			parsed.data.kind,
			parsed.data.date
		);
	} catch (error) {
		if (error instanceof PuzzleValidationError) {
			return { error: error.message };
		}
		throw error;
	}

	revalidatePath('/admin/puzzles');
	revalidatePath(`/admin/puzzles/${result.puzzleId}`);
	if (formString(formData, 'openGeneratedPuzzle') === 'true') {
		redirect(`/admin/puzzles/${result.puzzleId}`);
	}
	return {
		puzzleId: result.puzzleId,
		generation: (previousState.generation ?? 0) + 1
	};
}

export async function createEmptyPuzzleDraftAction(
	_previousState: PuzzleActionState,
	formData: FormData
): Promise<PuzzleActionState> {
	await requireAdmin();
	const parsed = z
		.object({ kind: z.enum(puzzleKinds), date: z.string() })
		.safeParse({
			kind: formString(formData, 'kind'),
			date: formString(formData, 'date')
		});
	if (!parsed.success) return { error: 'Choose a valid puzzle date and type.' };

	let result: Awaited<ReturnType<typeof createEmptyPuzzleDraftOperation>>;
	try {
		result = await createEmptyPuzzleDraftOperation(
			database,
			parsed.data.kind,
			parsed.data.date
		);
	} catch (error) {
		if (error instanceof PuzzleValidationError) {
			return { error: error.message };
		}
		throw error;
	}

	revalidatePath('/admin/puzzles');
	revalidatePath(`/admin/puzzles/${result.puzzleId}`);
	redirect(`/admin/puzzles/${result.puzzleId}`);
}

export async function savePuzzleAction(
	_previousState: PuzzleActionState,
	formData: FormData
): Promise<PuzzleActionState> {
	await requireAdmin();
	const intent = z
		.enum(['draft', 'publish'])
		.safeParse(formString(formData, 'intent') || 'draft');
	if (!intent.success) {
		return { error: 'Choose whether to save the draft or publish it.' };
	}
	const puzzleId = formString(formData, 'puzzleId');
	const input = {
		puzzleId,
		kind: formString(formData, 'kind'),
		date: formString(formData, 'date'),
		area: formString(formData, 'area'),
		era: formString(formData, 'era'),
		cardIds: formData
			.getAll('cardId')
			.filter((value): value is string => typeof value === 'string')
	};

	let result: Awaited<ReturnType<typeof savePuzzleOperation>>;
	try {
		result = await savePuzzleOperation(database, input, {
			status: intent.data === 'publish' ? 'published' : 'draft'
		});
	} catch (error) {
		if (error instanceof PuzzleValidationError) {
			return { error: error.message };
		}
		throw error;
	}

	revalidatePath('/admin/puzzles');
	revalidatePath(`/admin/puzzles/${result.puzzleId}`);
	redirect('/admin/puzzles');
}

export async function publishPuzzleAction(
	_previousState: PuzzleActionState,
	formData: FormData
): Promise<PuzzleActionState> {
	await requireAdmin();
	const parsedId = z.uuid().safeParse(formString(formData, 'puzzleId'));
	if (!parsedId.success) return { error: 'Choose a valid puzzle.' };

	const puzzleId = parsedId.data as UUID;
	try {
		await publishPuzzleOperation(database, puzzleId);
	} catch (error) {
		if (error instanceof PuzzleValidationError) {
			return { error: error.message };
		}
		throw error;
	}

	revalidatePath('/admin/puzzles');
	revalidatePath(`/admin/puzzles/${puzzleId}`);
	redirect('/admin/puzzles');
}
