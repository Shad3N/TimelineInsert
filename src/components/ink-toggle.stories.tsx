import { InkToggle } from '@/components/ink-toggle';
import { PaperCard } from '@/components/paper-card';

import preview from '../../.storybook/preview';

const meta = preview.meta({
	component: InkToggle,
	parameters: { layout: 'centered' },
	decorators: [
		Story => (
			<PaperCard>
				<Story />
			</PaperCard>
		)
	]
});

export const Unchecked = meta.story({
	args: { children: 'Show dates on placed cards' }
});

export const Checked = meta.story({
	args: { children: 'Daily reminder', defaultChecked: true }
});

export const Disabled = meta.story({
	args: { children: 'Show dates on placed cards', disabled: true }
});
