'use client';

import { getMockArchiveGames } from '@/user/mock-page-data';
import { useAsyncData } from '@/user/use-async-data';

export function useArchiveData() {
	return useAsyncData(getMockArchiveGames, 'Could not load archive data.');
}
