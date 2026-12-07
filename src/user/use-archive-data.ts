'use client';

import { getArchiveGames } from '@/user/archive-actions';
import { useAsyncData } from '@/user/use-async-data';

export function useArchiveData() {
	return useAsyncData(getArchiveGames, 'Could not load archive data.');
}
