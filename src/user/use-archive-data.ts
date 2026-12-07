'use client';

import { getArchivePuzzles } from '@/user/archive-actions';
import { useAsyncData } from '@/user/use-async-data';

export function useArchiveData() {
	return useAsyncData(getArchivePuzzles, 'Could not load archive data.');
}
