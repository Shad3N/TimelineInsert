import { PaperCard } from '@/components/paper-card';
import { StampButton } from '@/components/stamp-button';

import preview from '../../.storybook/preview';

const meta = preview.meta({
	component: StampButton,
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
	args: { children: 'Play' }
});

export const Disabled = meta.story({
	args: { children: 'Play', disabled: true }
});
