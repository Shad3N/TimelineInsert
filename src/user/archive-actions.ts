'use server';

import { getRegisteredUser } from '@/auth/session';
import { database } from '@/database/client';

import { getArchiveGamesFromDatabase } from './archive';

export async function getArchiveGames() {
	const user = await getRegisteredUser();
	if (!user) throw new Error('You must be signed in to view the archive.');

	return await getArchiveGamesFromDatabase(database, user.id);
}
