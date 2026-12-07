'use client';

import { ArchiveCalendar } from '@/app/archive/_components/archive-calendar';
import { ArchiveCalendarLoading } from '@/app/archive/_components/archive-calendar-loading';
import { PaperCard } from '@/components/surfaces/paper-card';
import { useArchiveData } from '@/user/use-archive-data';

export function ArchiveData({ today }: { today: string }) {
	const result = useArchiveData();

	if (result.status === 'loading') {
		return <ArchiveCalendarLoading />;
	}

	if (result.status === 'error') {
		return (
			<PaperCard>
				<p role="alert">{result.message}</p>
			</PaperCard>
		);
	}

	return <ArchiveCalendar puzzles={result.data} today={today} />;
}
