import { Game } from '@/components/game/game';
import type { Era } from '@/game/eras';
import {
	getMockImageSource,
	getUserGame,
	mockGameActions,
	mockPuzzleIdByEra,
	setMockGameProgress,
	setMockSignedIn
} from '@/game/mock-game';
import type { GameKind, GameState } from '@/game/types';

import { PageShell } from '../../../.storybook/page-shell';
import preview from '../../../.storybook/preview';

const eras: (Era | 'mixed')[] = [
	'ancient',
	'medieval',
	'early-modern',
	'modern',
	'contemporary',
	'mixed'
];

/** Loads the mock game of an era, played until `remainingCardCount` cards are left, or fresh without a count; 'mixed' reuses the medieval puzzle under the mixed skin. */
async function loadGame(
	era: Era | 'mixed',
	remainingCardCount = Infinity
): Promise<GameState> {
	const puzzleId = mockPuzzleIdByEra[era === 'mixed' ? 'medieval' : era];
	setMockGameProgress(puzzleId, remainingCardCount);
	return { ...(await getUserGame(puzzleId)), era };
}

const meta = preview.meta({
	title: 'Pages/Game in progress',
	parameters: {
		layout: 'fullscreen',
		nextjs: { navigation: { pathname: '/' } }
	},
	args: {
		era: 'medieval' as Era | 'mixed',
		kind: 'daily' as GameKind,
		isSignedIn: true,
		remainingCardCount: undefined as number | undefined
	},
	argTypes: {
		era: { control: 'select', options: eras },
		kind: { control: 'select', options: ['daily', 'weekly', 'archive'] }
	},
	loaders: [
		async ({ args }) => {
			setMockSignedIn(args['isSignedIn'] as boolean);
			return {
				initialState: await loadGame(
					args['era'] as Era | 'mixed',
					args['remainingCardCount'] as number | undefined
				)
			};
		}
	],
	render: (args, { loaded }) => (
		<PageShell>
			<Game
				key={JSON.stringify(args)}
				kind={args['kind'] as GameKind}
				initialState={loaded['initialState'] as GameState}
				actions={mockGameActions}
				getImageSource={image => getMockImageSource(image)!}
			/>
		</PageShell>
	)
});

export const InProgress = meta.story({});

/** Reloading a finished game shows the end screen at once. */
export const Finished = meta.story({ args: { remainingCardCount: 0 } });

/** The end screen of a player who is not signed in. */
export const FinishedAsGuest = meta.story({
	args: { remainingCardCount: 0, isSignedIn: false }
});

/** One card is left: placing it plays the transition into the end screen. */
export const LastCardLeft = meta.story({ args: { remainingCardCount: 1 } });
