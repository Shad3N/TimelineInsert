import { Game } from '@/components/game/game';
import {
	getMockImageSource,
	getUserGame,
	mockGameActions,
	mockPuzzleIdByEra
} from '@/game/mock-game';
import type { GameState } from '@/game/types';

import { PageShell } from '../../../../.storybook/page-shell';
import preview from '../../../../.storybook/preview';

const softWeaveStyles = `
.play-area-medieval-soft .play-area [data-timeline-band] > ol {
	background:
		var(--dash-ochre) left 0 top calc(var(--band) * 0.2) / 100% var(--stitch-height) no-repeat border-box border-box,
		var(--dash-green) left calc(var(--band) * 0.4) top calc(var(--band) * 0.45) / 100% var(--stitch-height) no-repeat border-box border-box,
		var(--dash-blue) left 0 top calc(var(--band) * 0.7) / 100% var(--stitch-height) no-repeat border-box border-box,
		var(--dash-ochre) left 0 bottom calc(var(--band) * 0.2) / 100% var(--stitch-height) no-repeat border-box border-box,
		var(--dash-green) left calc(var(--band) * 0.4) bottom calc(var(--band) * 0.45) / 100% var(--stitch-height) no-repeat border-box border-box,
		var(--dash-blue) left 0 bottom calc(var(--band) * 0.7) / 100% var(--stitch-height) no-repeat border-box border-box,
		repeating-linear-gradient(45deg, rgb(110 85 45 / calc(0.14 * var(--weave-strength))) 0 1px, transparent 1px 3px) padding-box,
		repeating-linear-gradient(-45deg, rgb(255 250 235 / calc(0.16 * var(--weave-strength))) 0 1px, transparent 1px 3px) padding-box,
		radial-gradient(circle at 30% 40%, rgb(255 250 235 / calc(0.1 * var(--weave-strength))) 0 0.7px, transparent 1.2px) 0 0 / 5px 5px padding-box,
		radial-gradient(circle at 70% 60%, rgb(70 50 25 / calc(0.1 * var(--weave-strength))) 0 0.7px, transparent 1.2px) 2px 3px / 7px 7px padding-box,
		linear-gradient(var(--wool), var(--wool)) padding-box;
	background-color: var(--linen);
}
`;

const meta = preview.meta({
	title: 'Prototypes/Play area – medieval soft weave',
	parameters: {
		layout: 'fullscreen',
		nextjs: { navigation: { pathname: '/' } }
	}
});

/** Story options that render the medieval mock game on its original cloth with a softer weave of the given strength. */
function softWeaveStory(weaveStrength: number) {
	return {
		loaders: [
			async () => ({
				initialState: {
					...(await getUserGame(mockPuzzleIdByEra.medieval)),
					era: 'medieval'
				} as GameState
			})
		],
		render: (
			_args: unknown,
			{ loaded }: { loaded: Record<string, unknown> }
		) => (
			<PageShell>
				<div
					className="play-area-medieval-soft flex flex-1 flex-col"
					style={{ '--weave-strength': weaveStrength } as React.CSSProperties}
				>
					<style>{softWeaveStyles}</style>
					<Game
						initialState={loaded['initialState'] as GameState}
						actions={mockGameActions}
						getImageSource={image => getMockImageSource(image)!}
					/>
				</div>
			</PageShell>
		)
	};
}

export const SoftWeave = meta.story(softWeaveStory(1));
export const FainterWeave = meta.story(softWeaveStory(0.5));
export const StrongerWeave = meta.story(softWeaveStory(1.6));
