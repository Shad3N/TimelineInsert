import { Suspense } from 'react';

import { ProfileContent } from '@/app/profile/_components/profile-content';
import { SignInPrompt } from '@/components/auth/sign-in-prompt';
import { getUser } from '@/user/get-user';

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
	const user = await getUser();

	if (user) {
		return <ProfileContent user={user} />;
	}

	return <SignInPrompt />;
}
