import { InkSelect } from '@/components/form/ink-select';

import preview from '../../../.storybook/preview';

const meta = preview.meta({
	component: InkSelect,
	parameters: { layout: 'centered' }
});

const options = [
	{ value: 'events', label: 'Events' },
	{ value: 'people', label: 'People' },
	{ value: 'places', label: 'Places', disabled: true },
	{ value: 'works', label: 'Works' }
];

export const Default = meta.story({
	args: { options, placeholder: 'Pick categories' }
});

export const Preselected = meta.story({
	args: { options, defaultValue: ['events', 'works'] }
});

export const Disabled = meta.story({
	args: { options, placeholder: 'Pick categories', disabled: true }
});
