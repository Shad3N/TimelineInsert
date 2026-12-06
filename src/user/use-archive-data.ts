'use client';

import { getMockArchiveGames } from '@/user/mock-page-data';
import { useAsyncData } from '@/user/use-async-data';

export function useArchiveData() {
	// TODO(backend): Load every game the signed-in player has played, per date:
	//   date, puzzle, moves and mistakes.
	return useAsyncData(getMockArchiveGames, 'Could not load archive data.');
}
