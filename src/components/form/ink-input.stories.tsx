import { InkInput } from '@/components/form/ink-input';
import { PaperCard } from '@/components/surfaces/paper-card';

import preview from '../../../.storybook/preview';

const meta = preview.meta({
	component: InkInput,
	parameters: { layout: 'centered' },
	decorators: [
		Story => (
			<PaperCard>
				<div className="w-72">
					<Story />
				</div>
			</PaperCard>
		)
	]
});

export const Underlined = meta.story({
	args: { label: 'Your name', variant: 'underlined' }
});

export const Outlined = meta.story({
	args: { label: 'Your name', variant: 'outlined', placeholder: 'Ada Lovelace' }
});

export const Disabled = meta.story({
	args: { label: 'Your name', variant: 'underlined', disabled: true }
});
