import { eq } from 'drizzle-orm';

import {
	type ActionResult,
	type CardEditFieldErrors,
	cardEditSchema
} from '@/admin/cards/schemas';
import type {
	StoredImage,
	storeCardImage
} from '@/card-bank/commons/store-image';
import { cards, images } from '@/database/schema';
import type { AppDatabase } from '@/database/test-database';
import type { UUID } from '@/types';

const notFound: ActionResult = { ok: false, message: 'Card not found' };

function imageErrorMessage(
	failure: Extract<StoredImage, { error: string }>
): string {
	switch (failure.error) {
		case 'not-free':
			return 'This file is not freely licensed or does not exist on Wikimedia Commons';
		case 'download-failed':
			return 'The image could not be downloaded, try again';
		case 'throttled': {
			const minutes = Math.ceil(failure.retryAfterSeconds / 60);
			return `Wikimedia is busy right now, try again in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
		}
	}
}

async function findCard(database: AppDatabase, id: string) {
	const [card] = await database
		.select({ id: cards.id, imageId: cards.imageId })
		.from(cards)
		.where(eq(cards.id, id as UUID));
	return card;
}

/**
 * Saves the title, area and image of a card. A new Commons file is stored (or reused)
 * first; when it cannot be, nothing changes and the form gets a field error.
 */
export async function updateCardOperation(
	database: AppDatabase,
	id: string,
	input: unknown,
	storeImage: typeof storeCardImage
): Promise<ActionResult> {
	const parsed = cardEditSchema.safeParse(input);
	if (!parsed.success) {
		const fieldErrors: CardEditFieldErrors = {};
		for (const issue of parsed.error.issues) {
			const field = issue.path[0] as keyof CardEditFieldErrors;
			fieldErrors[field] ??= issue.message;
		}
		return { ok: false, fieldErrors };
	}
	const card = await findCard(database, id);
	if (!card) {
		return notFound;
	}
	const { title, area, commonsFile } = parsed.data;
	let imageId = card.imageId;
	const [currentImage] = card.imageId
		? await database
				.select({ commonsFile: images.commonsFile })
				.from(images)
				.where(eq(images.id, card.imageId))
		: [];
	if (currentImage?.commonsFile !== commonsFile) {
		const stored = await storeImage(database, commonsFile);
		if ('error' in stored) {
			return {
				ok: false,
				fieldErrors: { commonsFile: imageErrorMessage(stored) }
			};
		}
		imageId = stored.imageId;
	}
	await database
		.update(cards)
		.set({ title, area, imageId, updatedAt: new Date() })
		.where(eq(cards.id, card.id));
	return { ok: true, id: card.id };
}

/**
 * Retires a card or brings it back. Cards are never deleted, since puzzles refer to them.
 */
export async function setRetiredOperation(
	database: AppDatabase,
	id: string,
	retired: boolean
): Promise<ActionResult> {
	const card = await findCard(database, id);
	if (!card) {
		return notFound;
	}
	// TODO: once puzzles exist, refuse or warn when the card is in a scheduled
	//   puzzle.
	await database
		.update(cards)
		.set({ retiredAt: retired ? new Date() : null, updatedAt: new Date() })
		.where(eq(cards.id, card.id));
	return { ok: true, id: card.id };
}
