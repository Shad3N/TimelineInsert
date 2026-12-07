import { z } from 'zod';

import { maxPuzzleCardCount, puzzleKinds } from '@/admin/puzzles/dates';
import { areas } from '@/card-bank/areas';
import { eras } from '@/card-bank/format';

export const puzzleInputSchema = z
	.object({
		puzzleId: z.uuid().optional(),
		kind: z.enum(puzzleKinds),
		date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
		area: z.enum(areas),
		era: z.enum(eras),
		cardIds: z.array(z.uuid()).min(2).max(maxPuzzleCardCount)
	})
	.refine(input => new Set(input.cardIds).size === input.cardIds.length, {
		path: ['cardIds'],
		message: 'A card can only appear once in a puzzle.'
	});

export type PuzzleInput = z.infer<typeof puzzleInputSchema>;
