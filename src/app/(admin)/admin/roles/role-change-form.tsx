'use client';

import { useActionState } from 'react';

import { changeAdminRole } from '@/admin/users/actions';
import { FillButton } from '@/components/buttons/fill-button';

export function RoleChangeForm({
	userId,
	isAdmin
}: {
	userId: string;
	isAdmin: boolean;
}) {
	const [state, action, pending] = useActionState(changeAdminRole, {});

	return (
		<form action={action} aria-busy={pending}>
			<input type="hidden" name="userId" value={userId} />
			<input type="hidden" name="intent" value={isAdmin ? 'revoke' : 'grant'} />
			<FillButton type="submit" variant="plain" disabled={pending}>
				{pending ? 'Saving…' : isAdmin ? 'Revoke admin' : 'Grant admin'}
			</FillButton>
			{state.message && (
				<p role={state.success ? 'status' : 'alert'} className="mt-1 text-sm">
					{state.message}
				</p>
			)}
		</form>
	);
}
