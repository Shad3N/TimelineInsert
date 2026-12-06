import { Game } from '@/components/game/game';
import type { Era } from '@/game/eras';
import {
	getMockImageSource,
	getUserGame,
	mockGameActions,
	mockPuzzleIdByEra
} from '@/game/mock-game';
import type { GameState } from '@/game/types';

import { PageShell } from '../../../../.storybook/page-shell';
import preview from '../../../../.storybook/preview';

const eras: (Era | 'mixed')[] = [
	'ancient',
	'medieval',
	'early-modern',
	'modern',
	'contemporary',
	'mixed'
];

const meta = preview.meta({
	title: 'Prototypes/Play area – eras',
	parameters: {
		layout: 'fullscreen',
		nextjs: { navigation: { pathname: '/' } }
	}
});

/** Story options that render the mock game of an era on the shared play area cloth. */
function eraStory(era: Era | 'mixed') {
	return {
		loaders: [
			async () => ({
				initialState: {
					...(await getUserGame(
						mockPuzzleIdByEra[era === 'mixed' ? 'medieval' : era]
					)),
					era
				} as GameState
			})
		],
		render: (
			_args: unknown,
			{ loaded }: { loaded: Record<string, unknown> }
		) => (
			<PageShell>
				<Game
					initialState={loaded['initialState'] as GameState}
					actions={mockGameActions}
					getImageSource={image => getMockImageSource(image)!}
				/>
			</PageShell>
		)
	};
}

export const Ancient = meta.story(eraStory(eras[0]!));
export const Medieval = meta.story(eraStory(eras[1]!));
export const EarlyModern = meta.story(eraStory(eras[2]!));
export const Modern = meta.story(eraStory(eras[3]!));
export const Contemporary = meta.story(eraStory(eras[4]!));
export const Mixed = meta.story(eraStory(eras[5]!));
