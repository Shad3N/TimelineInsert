import { InkCard } from '@/components/surfaces/ink-card';
import { PaperCard } from '@/components/surfaces/paper-card';

import preview from '../../../.storybook/preview';

const meta = preview.meta({
	component: InkCard,
	parameters: { layout: 'centered' },
	decorators: [
		Story => (
			<div className="grid aspect-[210/297] w-80">
				<PaperCard>
					<div className="grid gap-4">
						<Story />
						<InkCard>Battle of Hastings</InkCard>
					</div>
				</PaperCard>
			</div>
		)
	]
});

export const InsidePaper = meta.story({
	args: { children: 'Printing press' }
});
