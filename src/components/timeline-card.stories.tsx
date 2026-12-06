import type { TimelineCard as TimelineCardData } from '@/types';

import preview from '../../.storybook/preview';
import { TimelineCard, TimelineCardBack } from './timeline-card';

function storyCard(
	id: TimelineCardData['id'],
	title: string,
	year: number,
	{
		author,
		license,
		sourceUrl
	}: Omit<TimelineCardData['image'], 'id' | 'width' | 'height'>
): TimelineCardData {
	return {
		id,
		wikidata: null,
		title,
		description: '',
		date: { year, precision: 'year', approximate: false },
		tags: [],
		sitelinks: 0,
		image: { id, author, license, sourceUrl, width: 640, height: 480 }
	};
}

const marathon = storyCard(
	'00000000-0000-4000-8000-000000000001',
	'Battle of Marathon takes place',
	-490,
	{
		author: 'John Steeple Davis',
		license: 'Public domain',
		sourceUrl:
			'https://commons.wikimedia.org/wiki/File:Scene_of_the_Battle_of_Marathon.jpg'
	}
);
const marathonImage =
	'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/99/Scene_of_the_Battle_of_Marathon.jpg/960px-Scene_of_the_Battle_of_Marathon.jpg';

const tours = storyCard(
	'00000000-0000-4000-8000-000000000002',
	'Battle of Tours takes place',
	732,
	{
		author: 'Charles de Steuben',
		license: 'Public domain',
		sourceUrl:
			'https://commons.wikimedia.org/wiki/File:Steuben_-_Bataille_de_Poitiers.png'
	}
);
const toursImage =
	'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e7/Steuben_-_Bataille_de_Poitiers.png/960px-Steuben_-_Bataille_de_Poitiers.png';

const copernicus = storyCard(
	'00000000-0000-4000-8000-000000000003',
	'Nicolaus Copernicus dies',
	1543,
	{
		author: 'Unknown author',
		license: 'Public domain',
		sourceUrl:
			'https://commons.wikimedia.org/wiki/File:Nikolaus_Kopernikus_MOT.jpg'
	}
);
const copernicusImage =
	'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e2/Nikolaus_Kopernikus_MOT.jpg/960px-Nikolaus_Kopernikus_MOT.jpg';

const worldWarOne = storyCard(
	'00000000-0000-4000-8000-000000000004',
	'World War I begins',
	1914,
	{
		author: 'User:Hohum',
		license: 'Public domain',
		sourceUrl: 'https://commons.wikimedia.org/wiki/File:WWImontage.jpg'
	}
);
const worldWarOneImage =
	'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/20/WWImontage.jpg/960px-WWImontage.jpg';

const millau = storyCard(
	'00000000-0000-4000-8000-000000000005',
	'Millau Viaduct opens',
	2004,
	{
		author: 'W. Bulach',
		license: 'CC BY-SA 4.0',
		sourceUrl:
			'https://commons.wikimedia.org/wiki/File:00_0237_Millau_-_D%C3%A9partement_Aveyron.jpg'
	}
);
const millauImage =
	'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7e/00_0237_Millau_-_D%C3%A9partement_Aveyron.jpg/960px-00_0237_Millau_-_D%C3%A9partement_Aveyron.jpg';

const meta = preview.meta({
	component: TimelineCard,
	parameters: { layout: 'centered' },
	args: {
		card: tours,
		imageSource: toursImage,
		variant: 'placed',
		era: 'medieval'
	},
	decorators: [
		Story => (
			<div className="w-64 sm:w-80">
				<Story />
			</div>
		)
	]
});

export const Ancient = meta.story({
	args: { card: marathon, imageSource: marathonImage, era: 'ancient' }
});

export const Medieval = meta.story();

export const EarlyModern = meta.story({
	args: { card: copernicus, imageSource: copernicusImage, era: 'early-modern' }
});

export const Modern = meta.story({
	args: { card: worldWarOne, imageSource: worldWarOneImage, era: 'modern' }
});

export const Contemporary = meta.story({
	args: { card: millau, imageSource: millauImage, era: 'contemporary' }
});

export const Mixed = meta.story({ args: { era: 'mixed' } });

export const Hand = meta.story({ args: { variant: 'hand' } });

export const Anchor = meta.story({ args: { variant: 'anchor' } });

export const Correct = meta.story({ args: { feedback: 'correct' } });

export const Miss = meta.story({ args: { feedback: 'miss' } });

export const Back = meta.story({
	render: args => <TimelineCardBack cardId={args.card.id} era={args.era} />
});

export const ContemporaryBack = Back.extend({ args: { era: 'contemporary' } });
