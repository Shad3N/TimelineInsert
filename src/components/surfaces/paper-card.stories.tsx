import { PaperCard } from '@/components/surfaces/paper-card';

import preview from '../../../.storybook/preview';

const meta = preview.meta({
	component: PaperCard,
	parameters: { layout: 'centered' },
	decorators: [
		Story => (
			<div className="grid aspect-[210/297] w-80">
				<Story />
			</div>
		)
	]
});

export const WithText = meta.story({
	args: {
		children: (
			<p>
				Each day every player gets the same puzzle. Insert the event cards, one
				at a time, into the right place on the timeline.
			</p>
		)
	}
});

export const Raised = meta.story({
	args: {
		raised: true,
		children: <p>This card floats higher above the page.</p>
	}
});

export const WithTitle = meta.story({
	args: {
		children: (
			<>
				<h2 className="font-display text-3xl">Today's puzzle</h2>
				<p className="mt-3">
					Each day every player gets the same puzzle. Insert the event cards,
					one at a time, into the right place on the timeline.
				</p>
			</>
		)
	}
});
