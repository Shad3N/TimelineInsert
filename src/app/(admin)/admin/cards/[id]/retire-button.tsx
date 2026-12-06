'use client';

import { useState, useTransition } from 'react';

import { restoreCard, retireCard } from '@/admin/cards/actions';
import { FillButton } from '@/components/buttons/fill-button';
import { SlipButton } from '@/components/buttons/slip-button';
import { InkDialog } from '@/components/overlays/ink-dialog';
import { showToast } from '@/components/overlays/ink-toast';

/** Retires a card after a confirmation, or brings a retired card back. */
export function RetireButton({
	id,
	retired
}: {
	id: string;
	retired: boolean;
}) {
	const [open, setOpen] = useState(false);
	const [isPending, startTransition] = useTransition();

	function run() {
		startTransition(async () => {
			const result = retired ? await restoreCard(id) : await retireCard(id);
			setOpen(false);
			showToast(
				result.ok
					? retired
						? 'Card is back in the bank'
						: 'Card retired'
					: (result.message ?? 'Something went wrong')
			);
		});
	}

	if (retired) {
		return (
			<SlipButton type="button" onClick={run} disabled={isPending}>
				{isPending ? 'Restoring…' : 'Restore'}
			</SlipButton>
		);
	}
	return (
		<>
			<SlipButton type="button" onClick={() => setOpen(true)}>
				Retire
			</SlipButton>
			<InkDialog
				open={open}
				onClose={() => setOpen(false)}
				title="Retire this card?"
			>
				<p>
					A retired card leaves the bank and no new puzzle uses it. Nothing is
					deleted, and you can restore it at any time.
				</p>
				<div className="mt-4 flex gap-4">
					<FillButton
						variant="accented"
						type="button"
						onClick={run}
						disabled={isPending}
					>
						{isPending ? 'Retiring…' : 'Retire'}
					</FillButton>
					<FillButton
						variant="plain"
						type="button"
						onClick={() => setOpen(false)}
					>
						Cancel
					</FillButton>
				</div>
			</InkDialog>
		</>
	);
}
