import 'server-only';
import { asc, eq, sql } from 'drizzle-orm';

import { effectiveRole, requireAdmin } from '@/auth/authorization';
import { database } from '@/database/client';
import { user } from '@/database/schema/auth';

export async function listRegisteredUsers() {
	const actor = await requireAdmin();
	const canManage = actor.role === 'owner';
	const accounts = await database
		.select({
			id: user.id,
			name: user.name,
			role: user.role,
			email: canManage ? user.email : sql<null>`null`
		})
		.from(user)
		.where(eq(user.isAnonymous, false))
		.orderBy(asc(user.name), asc(user.id));

	return {
		canManage,
		accounts: accounts.map(account => ({
			...account,
			role: effectiveRole(account)
		}))
	};
}
