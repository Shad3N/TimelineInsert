'use client';

import { useActionState, useState } from 'react';

import { signOut } from '@/auth/actions';
import { FillButton } from '@/components/fill-button';
import { InkDialog } from '@/components/ink-dialog';
import { SlipButton } from '@/components/slip-button';

export function LogoutButton() {
	const [isDialogOpen, setDialogOpen] = useState(false);
	const [state, action, pending] = useActionState(signOut, {});

	return (
		<>
			<SlipButton onClick={() => setDialogOpen(true)}>Log out</SlipButton>
			<InkDialog
				open={isDialogOpen}
				onClose={() => setDialogOpen(false)}
				title="Log out?"
			>
				<p>Are you sure you want to log out?</p>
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
							{pending ? 'Logging out…' : 'Log out'}
						</FillButton>
					</div>
				</form>
			</InkDialog>
		</>
	);
}
