import { InkTable } from '@/components/surfaces/ink-table';
import { PaperCard } from '@/components/surfaces/paper-card';

import preview from '../../../.storybook/preview';

const meta = preview.meta({
	component: InkTable,
	parameters: { layout: 'centered' },
	decorators: [
		Story => (
			<div className="grid w-[40rem] max-w-[calc(100vw-2rem)]">
				<PaperCard>
					<Story />
				</PaperCard>
			</div>
		)
	]
});

export const Default = meta.story({
	args: {
		columns: ['Year', 'Event', 'Place'],
		rows: [
			['1066', 'Battle of Hastings', 'England'],
			['1215', 'Magna Carta sealed', 'Runnymede'],
			['1440', 'Printing press invented', 'Mainz'],
			['1492', 'Columbus reaches the Americas', 'Bahamas'],
			['1789', 'Storming of the Bastille', 'Paris']
		]
	}
});
