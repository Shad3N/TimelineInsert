import { FillButton } from '@/components/fill-button';
import { InkToaster, showToast } from '@/components/ink-toast';

import preview from '../../.storybook/preview';

const meta = preview.meta({
	component: InkToaster,
	parameters: { layout: 'centered' },
	decorators: [
		Story => (
			<>
				<Story />
				<FillButton variant="accented" onClick={() => showToast('Copied')}>
					Copy link
				</FillButton>
			</>
		)
	]
});

export const Copied = meta.story();
