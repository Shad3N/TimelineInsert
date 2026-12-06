import 'server-only';

import { parseSetCookieHeader, toCookieOptions } from 'better-auth/cookies';
import { cookies, headers } from 'next/headers';

import { auth } from '@/auth/server';
import { environment } from '@/environment';

/** Dispatches an auth mutation through Better Auth's origin checks and rate limit. */
export async function postAuth(path: string, body: object): Promise<Response> {
	const requestHeaders = new Headers(await headers());
	requestHeaders.set('content-type', 'application/json');
	requestHeaders.delete('content-length');

	const response = await auth.handler(
		new Request(new URL(`/api/auth${path}`, environment.betterAuthUrl), {
			method: 'POST',
			headers: requestHeaders,
			body: JSON.stringify(body)
		})
	);

	if (response.ok) {
		const cookieStore = await cookies();
		for (const header of response.headers.getSetCookie()) {
			for (const [name, cookie] of parseSetCookieHeader(header)) {
				cookieStore.set(name, cookie.value, toCookieOptions(cookie));
			}
		}
	}

	return response;
}
