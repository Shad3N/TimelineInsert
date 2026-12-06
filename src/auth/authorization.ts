import 'server-only';
import { and, eq } from 'drizzle-orm';

import { getRegisteredUser } from '@/auth/session';
import { database } from '@/database/client';
import { user } from '@/database/schema/auth';
import { environment } from '@/environment';

export type EffectiveRole = 'user' | 'admin' | 'owner';
export type RegisteredActor = {
	id: string;
	name: string;
	role: EffectiveRole;
};

export class AccessDeniedError extends Error {
	constructor(readonly status: 401 | 403) {
		super(status === 401 ? 'Sign in to continue.' : 'Access denied.');
		this.name = 'AccessDeniedError';
	}
}

/** Resolve the role for a registered row from the database. */
export function effectiveRole(
	account: Pick<typeof user.$inferSelect, 'id' | 'role'>
): EffectiveRole {
	if (account.id === environment.ownerUserId) return 'owner';

	return account.role === 'admin' ? 'admin' : 'user';
}

export async function getRegisteredActor(): Promise<RegisteredActor | null> {
	const sessionUser = await getRegisteredUser();
	if (!sessionUser) return null;

	const [account] = await database
		.select({ id: user.id, name: user.name, role: user.role })
		.from(user)
		.where(and(eq(user.id, sessionUser.id), eq(user.isAnonymous, false)))
		.limit(1);

	return account ? { ...account, role: effectiveRole(account) } : null;
}

export async function requireRegisteredUser(): Promise<RegisteredActor> {
	const actor = await getRegisteredActor();
	if (!actor) throw new AccessDeniedError(401);

	return actor;
}

export async function requireAdmin(): Promise<RegisteredActor> {
	const actor = await requireRegisteredUser();
	if (actor.role === 'user') throw new AccessDeniedError(403);

	return actor;
}

export async function requireOwner(): Promise<RegisteredActor> {
	const actor = await requireRegisteredUser();
	if (actor.role !== 'owner') throw new AccessDeniedError(403);

	return actor;
}
