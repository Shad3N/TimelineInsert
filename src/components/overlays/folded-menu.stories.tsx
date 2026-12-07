import { FoldedMenu } from '@/components/overlays/folded-menu';

import preview from '../../../.storybook/preview';

const meta = preview.meta({
	component: FoldedMenu,
	parameters: { layout: 'centered' }
});

export const Default = meta.story({
	args: {
		label: 'Menu',
		items: ['Today', 'Timeline', 'Archive', 'About'].map(label => ({
			label,
			onSelect: () => {}
		}))
	}
});

export const DisabledMenu = meta.story({
	args: { ...Default.input.args, disabled: true }
});

export const DisabledItem = meta.story({
	args: {
		label: 'Menu',
		items: [
			{ label: 'Today', onSelect: () => {} },
			{ label: 'Timeline', onSelect: () => {}, disabled: true },
			{ label: 'Archive', onSelect: () => {} }
		]
	}
});
