'use server';

import { revalidatePath } from 'next/cache';

import { assertAdminDemoEnabled } from '@/admin/access';
import {
	setRetiredOperation,
	updateCardOperation
} from '@/admin/cards/operations';
import type { ActionResult } from '@/admin/cards/schemas';
import { storeCardImage } from '@/card-bank/commons/store-image';
import { database } from '@/database/client';

function revalidateCard(id: string) {
	revalidatePath('/admin/cards');
	revalidatePath(`/admin/cards/${id}`);
}

/** Saves the title, area and image of a card from the edit form. */
export async function updateCard(
	id: string,
	input: unknown
): Promise<ActionResult> {
	assertAdminDemoEnabled();
	const result = await updateCardOperation(database, id, input, storeCardImage);
	if (result.ok) {
		revalidateCard(id);
	}
	return result;
}

/** Takes a card out of the bank without deleting it. */
export async function retireCard(id: string): Promise<ActionResult> {
	assertAdminDemoEnabled();
	const result = await setRetiredOperation(database, id, true);
	if (result.ok) {
		revalidateCard(id);
	}
	return result;
}

/** Brings a retired card back into the bank. */
export async function restoreCard(id: string): Promise<ActionResult> {
	assertAdminDemoEnabled();
	const result = await setRetiredOperation(database, id, false);
	if (result.ok) {
		revalidateCard(id);
	}
	return result;
}
