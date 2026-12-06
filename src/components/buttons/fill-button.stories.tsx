import { FillButton } from '@/components/buttons/fill-button';
import { PaperCard } from '@/components/surfaces/paper-card';

import preview from '../../../.storybook/preview';

const meta = preview.meta({
	component: FillButton,
	parameters: { layout: 'centered' },
	decorators: [
		Story => (
			<PaperCard>
				<Story />
			</PaperCard>
		)
	]
});

export const Accented = meta.story({
	args: { variant: 'accented', children: 'Play today' }
});

export const Plain = meta.story({
	args: { variant: 'plain', children: 'Play today' }
});

export const Disabled = meta.story({
	args: { variant: 'accented', children: 'Play today', disabled: true },
	render: args => (
		<div className="flex gap-4">
			<FillButton {...args} />
			<FillButton {...args} variant="plain" />
		</div>
	)
});
