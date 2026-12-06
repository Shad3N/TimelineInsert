'use client';

import { useActionState, useState } from 'react';

import { signOut } from '@/auth/actions';
import { FillButton } from '@/components/buttons/fill-button';
import { InkDialog } from '@/components/overlays/ink-dialog';

export function SignOutButton() {
	const [isDialogOpen, setDialogOpen] = useState(false);
	const [state, action, pending] = useActionState(signOut, {});

	return (
		<>
			<button
				type="button"
				aria-haspopup="dialog"
				onClick={() => setDialogOpen(true)}
				className="text-accent cursor-pointer whitespace-nowrap underline underline-offset-2"
			>
				Sign out
			</button>
			<InkDialog
				open={isDialogOpen}
				onClose={() => setDialogOpen(false)}
				title="Sign out?"
			>
				<p>Are you sure you want to sign out?</p>
				<form action={action} className="mt-6">
					{state.message && (
						<p role="alert" className="mb-4 text-sm">
							{state.message}
						</p>
					)}
					<div className="flex justify-end gap-4">
						<FillButton
							type="button"
							variant="plain"
							onClick={() => setDialogOpen(false)}
						>
							Cancel
						</FillButton>
						<FillButton type="submit" variant="accented" disabled={pending}>
							{pending ? 'Signing out…' : 'Sign out'}
						</FillButton>
					</div>
				</form>
			</InkDialog>
		</>
	);
}
