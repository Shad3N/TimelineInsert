'use client';

import { useState, useTransition } from 'react';

import { FillButton } from '@/components/fill-button';
import { InkDialog } from '@/components/ink-dialog';
import { SlipButton } from '@/components/slip-button';
import { logOut } from '@/user/actions';

export function LogoutButton() {
	const [isDialogOpen, setDialogOpen] = useState(false);
	const [isPending, startTransition] = useTransition();

	function confirmLogOut() {
		startTransition(async () => {
			await logOut();
			setDialogOpen(false);
		});
	}

	return (
		<>
			<SlipButton onClick={() => setDialogOpen(true)}>Log out</SlipButton>
			<InkDialog
				open={isDialogOpen}
				onClose={() => setDialogOpen(false)}
				title="Log out?"
			>
				<p>Are you sure you want to log out?</p>
				<div className="mt-6 flex justify-end gap-4">
					<FillButton variant="plain" onClick={() => setDialogOpen(false)}>
						Cancel
					</FillButton>
					<FillButton
						variant="accented"
						onClick={confirmLogOut}
						disabled={isPending}
					>
						Log out
					</FillButton>
				</div>
			</InkDialog>
		</>
	);
}
