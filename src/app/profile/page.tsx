import { Suspense } from 'react';

import { ProfileContent } from '@/app/profile/_components/profile-content';
import { FillButton } from '@/components/fill-button';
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

	return (
		<div className="border-rule border border-dashed px-6 py-10 text-center">
			<h2 className="font-display text-xl font-semibold">
				Keep your streak with an account
			</h2>
			<p className="text-ink-muted mx-auto mt-1 max-w-sm">
				You are not signed in. Sign in to track your statistics, achievements,
				and game history.
			</p>
			{/* TODO implement sign-in */}
			<div className="mt-5">
				<FillButton variant="accented" disabled>
					Sign in
				</FillButton>
			</div>
		</div>
	);
}
