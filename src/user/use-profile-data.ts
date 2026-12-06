'use client';

import { getMockProfileData } from '@/user/mock-page-data';
import { useAsyncData } from '@/user/use-async-data';

export function useProfileData() {
	// TODO(backend): Load the signed-in player's profile: games played, current
	//   and best daily streak, first-try rate, earned achievements with the
	//   date each was earned, and the most recent played games with date,
	//   puzzle, moves and mistakes.
	return useAsyncData(getMockProfileData, 'Could not load profile data.');
}
