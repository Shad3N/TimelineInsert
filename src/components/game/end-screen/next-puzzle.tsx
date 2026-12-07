'use client';

import { useEffect, useState } from 'react';

import { FixedDigits } from '@/components/fixed-digits';
import { PaperCard } from '@/components/surfaces/paper-card';

const secondMilliseconds = 1000;
const dayMilliseconds = 24 * 60 * 60 * secondMilliseconds;

/** When the next puzzle of the kind opens, in local time: the next midnight for the daily, the next Monday midnight for the weekly. */
function findNextPuzzleStart(kind: 'daily' | 'weekly', now: Date) {
	const start = new Date(now);
	start.setHours(24, 0, 0, 0);
	if (kind === 'weekly') {
		start.setDate(start.getDate() + ((8 - start.getDay()) % 7));
	}
	return start;
}

function formatCountdown(milliseconds: number) {
	const totalSeconds = Math.max(
		0,
		Math.ceil(milliseconds / secondMilliseconds)
	);
	const [days, hours, minutes, seconds] = [
		Math.floor(totalSeconds / (dayMilliseconds / secondMilliseconds)),
		Math.floor(totalSeconds / 3600) % 24,
		Math.floor(totalSeconds / 60) % 60,
		totalSeconds % 60
	];
	const clock = [hours, minutes, seconds]
		.map(unit => String(unit).padStart(2, '0'))
		.join(':');
	return days > 0 ? `${days} d ${clock}` : clock;
}

/** Counts down to the next puzzle of the kind, ticking every second. */
export function NextPuzzle({ kind }: { kind: 'daily' | 'weekly' }) {
	const [remaining, setRemaining] = useState<number>();

	useEffect(() => {
		const update = () => {
			const now = new Date();
			setRemaining(findNextPuzzleStart(kind, now).getTime() - now.getTime());
		};
		update();
		const interval = setInterval(update, secondMilliseconds);
		return () => clearInterval(interval);
	}, [kind]);

	return (
		<PaperCard>
			<h2 className="font-display text-2xl">Sit tight</h2>
			<p className="text-ink-muted mt-1 font-sans">
				{kind === 'daily' ? 'Next puzzle in' : 'Next weekly challenge in'}
			</p>
			<p className="font-display mt-1 text-4xl">
				<FixedDigits>
					{remaining === undefined ? '' : formatCountdown(remaining)}
				</FixedDigits>
			</p>
		</PaperCard>
	);
}
