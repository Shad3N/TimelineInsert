import { StampButton } from '@/components/buttons/stamp-button';
import { PaperCard } from '@/components/surfaces/paper-card';

import preview from '../../../.storybook/preview';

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
