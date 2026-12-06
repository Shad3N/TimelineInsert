import { useState } from 'react';

import { FillButton } from '@/components/buttons/fill-button';
import { InkDialog } from '@/components/overlays/ink-dialog';

import preview from '../../../.storybook/preview';

const meta = preview.meta({
	component: InkDialog,
	parameters: { layout: 'centered' }
});

export const WithActions = meta.story({
	args: {
		open: false,
		onClose: () => {},
		title: 'Leave the puzzle?',
		children: (
			<p>Your placed cards are kept, and you can come back to finish today.</p>
		)
	},
	render: args => {
		const [open, setOpen] = useState(false);
		return (
			<>
				<FillButton variant="accented" onClick={() => setOpen(true)}>
					Open dialog
				</FillButton>
				<InkDialog {...args} open={open} onClose={() => setOpen(false)}>
					{args.children}
					<div className="mt-6 flex justify-end gap-4">
						<FillButton variant="accented" onClick={() => setOpen(false)}>
							Stay
						</FillButton>
						<FillButton variant="plain" onClick={() => setOpen(false)}>
							Leave
						</FillButton>
					</div>
				</InkDialog>
			</>
		);
	}
});
