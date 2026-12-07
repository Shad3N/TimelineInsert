'use server';

import { z } from 'zod';

import { getOrCreatePlayer } from '@/auth/session';
import { database } from '@/database/client';
import type { UUID } from '@/types';

import {
	getEndScreenStatsFromDatabase,
	placeCardInDatabase,
	previewNextCardFromDatabase,
	revealCardInDatabase
} from './persistence';

const uuidSchema = z.uuid();

function parseUuid(value: string): UUID {
	const result = uuidSchema.safeParse(value);
	if (!result.success) throw new Error('Invalid game identifier.');
	return result.data as UUID;
}

export async function revealCard(puzzleId: UUID) {
	const parsedPuzzleId = parseUuid(puzzleId);
	return await revealCardInDatabase(
		database,
		await getOrCreatePlayer(),
		parsedPuzzleId
	);
}

export async function previewNextCard(puzzleId: UUID) {
	const parsedPuzzleId = parseUuid(puzzleId);
	return await previewNextCardFromDatabase(
		database,
		await getOrCreatePlayer(),
		parsedPuzzleId
	);
}

export async function placeCard(
	puzzleId: UUID,
	cardId: UUID,
	gapIndex: number
) {
	const parsedPuzzleId = parseUuid(puzzleId);
	const parsedCardId = parseUuid(cardId);
	const parsedGapIndex = z.number().int().nonnegative().safeParse(gapIndex);
	if (!parsedGapIndex.success) {
		throw new Error('Timeline gap must be a non-negative integer.');
	}
	return await placeCardInDatabase(
		database,
		await getOrCreatePlayer(),
		parsedPuzzleId,
		parsedCardId,
		parsedGapIndex.data
	);
}

export async function getEndScreenStats(puzzleId: UUID) {
	const parsedPuzzleId = parseUuid(puzzleId);
	return await getEndScreenStatsFromDatabase(
		database,
		await getOrCreatePlayer(),
		parsedPuzzleId
	);
}
