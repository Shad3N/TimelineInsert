import { HatchSpinner } from '@/components/loading-spinner';

import preview from '../../.storybook/preview';

const meta = preview.meta({
	component: HatchSpinner,
	parameters: { layout: 'centered' }
});

export const Variants = meta.story({
	render: () => (
		<div className="flex items-center gap-12">
			<HatchSpinner shape="circle" />
			<HatchSpinner shape="square" />
		</div>
	)
});

export const Labelled = meta.story({
	parameters: { layout: 'padded' },
	render: () => <HatchSpinner shape="rectangle" screenName="daily puzzle" />
});
