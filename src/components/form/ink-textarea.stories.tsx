import { InkTextarea } from '@/components/form/ink-textarea';
import { PaperCard } from '@/components/surfaces/paper-card';

import preview from '../../../.storybook/preview';

const meta = preview.meta({
	component: InkTextarea,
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
	args: { label: 'Your story', variant: 'underlined' }
});

export const Outlined = meta.story({
	args: {
		label: 'Your story',
		variant: 'outlined',
		placeholder: 'Once upon a time'
	}
});

export const Disabled = meta.story({
	args: { label: 'Your story', variant: 'underlined', disabled: true }
});
