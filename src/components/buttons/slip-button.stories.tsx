import { SlipButton } from '@/components/buttons/slip-button';
import { PaperCard } from '@/components/surfaces/paper-card';

import preview from '../../../.storybook/preview';

const meta = preview.meta({
	component: SlipButton,
	parameters: { layout: 'centered' },
	decorators: [
		Story => (
			<PaperCard>
				<Story />
			</PaperCard>
		)
	]
});

export const OnPaper = meta.story({
	args: { children: 'Play today' }
});

export const Disabled = meta.story({
	args: { children: 'Play today', disabled: true }
});
