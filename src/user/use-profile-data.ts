'use client';

import { getProfileData } from '@/user/profile-actions';
import { useAsyncData } from '@/user/use-async-data';

export function useProfileData() {
	return useAsyncData(getProfileData, 'Could not load profile data.');
}
