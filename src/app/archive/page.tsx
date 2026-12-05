import { io } from 'next/cache';
import { Suspense } from 'react';

import { ArchiveCalendar } from '@/app/archive/_components/archive-calendar';
import { ArchiveCalendarLoading } from '@/app/archive/_components/archive-calendar-loading';
import { SignInPrompt } from '@/components/auth/sign-in-prompt';
import { getUser } from '@/user/get-user';

export default function ArchivePage() {
	return (
		<div className="flex flex-col gap-8">
			<h1 className="font-display text-4xl">Archive</h1>
			<Suspense fallback={<ArchiveCalendarLoading />}>
				<ArchiveSession />
			</Suspense>
		</div>
	);
}

async function ArchiveSession() {
	const user = await getUser();

	if (!user) {
		return <SignInPrompt />;
	}

	await io();
	const today = new Date().toISOString().slice(0, 10);

	return <ArchiveCalendar games={user.playedGames} today={today} />;
}
