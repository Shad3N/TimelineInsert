'use server';

import { getRegisteredUser } from '@/auth/session';
import { database } from '@/database/client';

import { getProfileDataFromDatabase } from './profile';

export async function getProfileData() {
	const user = await getRegisteredUser();
	if (!user) throw new Error('You must be signed in to view your profile.');

	return await getProfileDataFromDatabase(database, user.id, new Date());
}
