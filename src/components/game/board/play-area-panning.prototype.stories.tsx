import type { PointerEvent, ReactNode } from 'react';

import { PlayArea } from '@/components/game/board/play-area';
import { Timeline } from '@/components/game/board/timeline';
import {
	getMockImageSource,
	getUserGame,
	mockPuzzleIdByEra
} from '@/game/mock-game';
import type { TimelineEntry } from '@/game/types';
import type { UUID } from '@/types';

import preview from '../../../../.storybook/preview';

const entryCount = 14;

const meta = preview.meta({
	title: 'Prototypes/Timeline panning',
	parameters: { layout: 'padded' }
});

/** The cloth with native horizontal scrolling; a mouse drag on empty cloth moves the scroll position with the pointer. */
function SimplePlayArea({
	isHoldingCard,
	children
}: {
	isHoldingCard: boolean;
	children: ReactNode;
}) {
	const startDrag = (event: PointerEvent<HTMLDivElement>) => {
		const band = event.currentTarget.querySelector<HTMLElement>(
			'[data-timeline-band]'
		)!;
		const target = event.target as Element;
		if (
			isHoldingCard ||
			event.pointerType !== 'mouse' ||
			target.closest('.timeline-card, button')
		)
			return;
		const anchor = event.clientX + band.scrollLeft;
		const drag = (move: globalThis.PointerEvent) => {
			band.scrollLeft = anchor - move.clientX;
		};
		band.setPointerCapture(event.pointerId);
		band.addEventListener('pointermove', drag);
		band.addEventListener(
			'pointerup',
			() => band.removeEventListener('pointermove', drag),
			{ once: true }
		);
	};

	return (
		<div
			className="play-area isolate cursor-grab select-none"
			onPointerDown={startDrag}
		>
			{children}
		</div>
	);
}

export const CurrentVersusSimple = meta.story({
	loaders: [
		async () => ({
			anchor: (await getUserGame(mockPuzzleIdByEra.medieval)).timeline[0]!
		})
	],
	render: (_args, { loaded }) => {
		const anchor = loaded['anchor'] as TimelineEntry;
		const entries = Array.from({ length: entryCount }, (_, index) => ({
			...anchor,
			id: `${anchor.id}-${index}` as UUID
		}));
		const timeline = (
			<Timeline
				era="medieval"
				entries={entries}
				placements={[]}
				isHoldingCard={false}
				blockedGapIndices={[]}
				getImageSource={image => getMockImageSource(image)!}
				onPlace={() => undefined}
				rejectedCardId={undefined}
				onRejectionSettled={() => undefined}
				onCorrectSettled={() => undefined}
			/>
		);
		return (
			<div className="flex flex-col gap-8">
				<h2 className="font-display text-xl">Current: drag with momentum</h2>
				<PlayArea isHoldingCard={false}>{timeline}</PlayArea>
				<h2 className="font-display text-xl">
					Simple: native scroll plus plain drag
				</h2>
				<SimplePlayArea isHoldingCard={false}>{timeline}</SimplePlayArea>
			</div>
		);
	}
});
