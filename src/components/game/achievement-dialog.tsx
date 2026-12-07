'use client';

import { useState } from 'react';

import { FillButton } from '@/components/buttons/fill-button';
import { InkDialog } from '@/components/overlays/ink-dialog';
import {
	type AchievementId,
	achievements,
	rarities
} from '@/game/achievements';

/** Shows the earned achievements one at a time while `isOpen`; the button advances to the next one and closes the dialog after the last. */
export function AchievementDialog({
	achievementIds,
	isOpen
}: {
	achievementIds: AchievementId[];
	isOpen: boolean;
}) {
	const [index, setIndex] = useState(0);
	const [isDismissed, setIsDismissed] = useState(false);
	const achievementId = achievementIds[index];
	if (!achievementId) return null;
	const { title, description, icon, rarity } = achievements[achievementId];
	const { label, color } = rarities[rarity];
	const isLast = index === achievementIds.length - 1;

	return (
		<InkDialog
			open={isOpen && !isDismissed}
			onClose={() => setIsDismissed(true)}
			title={title}
		>
			<div className="flex flex-col items-center gap-3 text-center">
				<span className={`${icon} ${color} size-20`} />
				<p className="text-ink-muted text-sm tracking-widest uppercase">
					{label} achievement earned
				</p>
				<p>{description}</p>
			</div>
			<div className="mt-4 flex justify-center">
				<FillButton
					variant="accented"
					onClick={() => (isLast ? setIsDismissed(true) : setIndex(index + 1))}
				>
					{isLast ? 'Yay!' : 'Next'}
				</FillButton>
			</div>
		</InkDialog>
	);
}
