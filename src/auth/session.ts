import 'server-only';
import { headers } from 'next/headers';

import { postAuth } from '@/auth/request';
import { auth } from '@/auth/server';

export type PlayerIdentity = {
	id: string;
	isAnonymous: boolean;
};

export async function getSession() {
	return await auth.api.getSession({ headers: await headers() });
}

export async function getRegisteredUser() {
	const session = await getSession();
	return session && !session.user.isAnonymous ? session.user : null;
}

/** Looks up an existing player without creating a guest. */
export async function getPlayer(): Promise<PlayerIdentity | null> {
	const session = await getSession();
	if (!session) return null;

	return {
		id: session.user.id,
		isAnonymous: session.user.isAnonymous === true
	};
}

/** Call once from a Server Action or Route Handler that starts play. */
export async function getOrCreatePlayer(): Promise<PlayerIdentity> {
	const player = await getPlayer();
	if (player) return player;

	const response = await postAuth('/sign-in/anonymous', {});
	if (!response.ok) {
		throw new Error(
			`Could not start a guest session (HTTP ${response.status}).`
		);
	}

	const result: unknown = await response.json();
	const user =
		result && typeof result === 'object' && 'user' in result
			? result.user
			: null;
	if (
		!user ||
		typeof user !== 'object' ||
		!('id' in user) ||
		typeof user.id !== 'string' ||
		!user.id ||
		!('isAnonymous' in user) ||
		user.isAnonymous !== true
	) {
		throw new Error('Invalid guest session response.');
	}

	return { id: user.id, isAnonymous: true };
}
