'use client';

import { ProfileContent } from '@/app/profile/_components/profile-content';
import { useProfileData } from '@/user/use-profile-data';

export function ProfileData({ displayName }: { displayName: string }) {
	const result = useProfileData();

	if (result.status === 'loading') {
		return <ProfileContent displayName={displayName} loading />;
	}

	if (result.status === 'error') {
		return <ProfileContent displayName={displayName} error={result.message} />;
	}

	return <ProfileContent displayName={displayName} data={result.data} />;
}
