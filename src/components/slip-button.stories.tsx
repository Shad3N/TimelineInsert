import { PaperCard } from '@/components/paper-card';
import { SlipButton } from '@/components/slip-button';

import preview from '../../.storybook/preview';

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
