'use server';

import { getRegisteredUser } from '@/auth/session';
import { database } from '@/database/client';

import { getArchivePuzzlesFromDatabase } from './archive';

export async function getArchivePuzzles() {
	const user = await getRegisteredUser();
	if (!user) throw new Error('You must be signed in to view the archive.');

	return await getArchivePuzzlesFromDatabase(database, user.id, new Date());
}
