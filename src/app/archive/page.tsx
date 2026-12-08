import type { Metadata } from 'next';
import { io } from 'next/cache';
import { Suspense } from 'react';

import { ArchiveCalendarLoading } from '@/app/archive/_components/archive-calendar-loading';
import { ArchiveData } from '@/app/archive/_components/archive-data';
import { getRegisteredUser } from '@/auth/session';
import { SignInPrompt } from '@/components/auth/sign-in-prompt';

export const metadata: Metadata = {
	title: 'Archive',
	description: 'Play the daily and weekly puzzles you missed.'
};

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
	const user = await getRegisteredUser();

	if (!user) {
		return <SignInPrompt returnTo="/archive" purpose="archive" />;
	}

	await io();
	const today = new Date().toISOString().slice(0, 10);

	return <ArchiveData today={today} />;
}
