import type { Metadata } from 'next';
import { Suspense } from 'react';

import { ProfileContent } from '@/app/profile/_components/profile-content';
import { ProfileData } from '@/app/profile/_components/profile-data';
import { getRegisteredUser } from '@/auth/session';
import { SignInPrompt } from '@/components/auth/sign-in-prompt';

export const metadata: Metadata = {
	title: 'Profile',
	description: 'Your statistics, achievements and game history.'
};

export default function ProfilePage() {
	return (
		<div className="flex flex-col gap-8">
			<h1 className="font-display text-4xl">Profile</h1>
			<Suspense fallback={<ProfileContent loading />}>
				<ProfileSession />
			</Suspense>
		</div>
	);
}

async function ProfileSession() {
	const user = await getRegisteredUser();

	if (!user) {
		return <SignInPrompt returnTo="/profile" />;
	}

	return <ProfileData displayName={user.name} />;
}
