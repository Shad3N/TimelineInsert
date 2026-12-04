'use server';

import { cookies } from 'next/headers';

import { mockSessionCookie } from './get-user';

export async function logOut() {
	const cookieStore = await cookies();
	cookieStore.set(mockSessionCookie, 'signed-out', {
		httpOnly: true,
		sameSite: 'lax',
		path: '/'
	});
}
