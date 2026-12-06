'use client';

import { useActionState } from 'react';

import { signOut } from '@/auth/actions';

export function SignOutForm() {
	const [state, action, pending] = useActionState(signOut, {});

	return (
		<form action={action}>
			<button
				type="submit"
				disabled={pending}
				className="text-accent cursor-pointer whitespace-nowrap underline underline-offset-2 disabled:opacity-60"
			>
				{pending ? 'Signing out…' : 'Sign out'}
			</button>
			{state.message && <p role="alert" className="text-sm">{state.message}</p>}
		</form>
	);
}
