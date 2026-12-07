'use server';

import { and, eq, ne } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import { AccessDeniedError, requireOwner } from '@/auth/authorization';
import { database } from '@/database/client';
import { user } from '@/database/schema/auth';

const roleChange = z.object({
	userId: z.string().min(1).max(128),
	intent: z.enum(['grant', 'revoke'])
});

export type RoleChangeState = { message?: string; success?: boolean };

export async function changeAdminRole(
	_previousState: RoleChangeState,
	formData: FormData
): Promise<RoleChangeState> {
	try {
		const owner = await requireOwner();
		const result = roleChange.safeParse({
			userId: formData.get('userId'),
			intent: formData.get('intent')
		});
		if (!result.success) return { message: 'Invalid role change.' };

		const { userId, intent } = result.data;
		if (userId === owner.id)
			return { message: 'The owner role is set by the environment.' };

		const [updated] = await database
			.update(user)
			.set({ role: intent === 'grant' ? 'admin' : 'user' })
			.where(
				and(
					eq(user.id, userId),
					ne(user.id, owner.id),
					eq(user.isAnonymous, false)
				)
			)
			.returning({ id: user.id });

		if (!updated) return { message: 'Registered user not found.' };

		revalidatePath('/admin/roles');
		return {
			success: true,
			message:
				intent === 'grant' ? 'Admin access granted.' : 'Admin access revoked.'
		};
	} catch (error) {
		if (error instanceof AccessDeniedError) {
			return { message: 'Only the owner can change roles.' };
		}

		return { message: 'Could not change the role. Please try again.' };
	}
}
