'use client';

import { useEffect, useState } from 'react';

import type { UUID } from '@/types';

import type { EndScreenStats, GameActions } from './types';

/** The end-screen stats of a finished puzzle, undefined until the server has answered. */
export function useEndScreenStats(
	puzzleId: UUID,
	getEndScreenStats: GameActions['getEndScreenStats']
) {
	const [stats, setStats] = useState<EndScreenStats>();

	useEffect(() => {
		let isCurrent = true;
		void getEndScreenStats(puzzleId).then(
			result => isCurrent && setStats(result)
		);
		return () => {
			isCurrent = false;
		};
	}, [puzzleId, getEndScreenStats]);

	return stats;
}
