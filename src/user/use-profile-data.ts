'use client';

import { getMockProfileData } from '@/user/mock-page-data';
import { useAsyncData } from '@/user/use-async-data';

export function useProfileData() {
	return useAsyncData(getMockProfileData, 'Could not load profile data.');
}
