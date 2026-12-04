import { setTimeout as sleep } from 'node:timers/promises';

import { wikimediaUserAgent } from '@/const';

const retryStatuses = new Set([429, 503]);

const defaultRetryAfterSeconds = 5;

function retryDelayMilliseconds(response: Response): number {
	const seconds = Number(response.headers.get('Retry-After'));
	return (
		(Number.isFinite(seconds) && seconds > 0
			? seconds
			: defaultRetryAfterSeconds) * 1000
	);
}

/**
 * Fetches with the project User-Agent, as Wikimedia asks of automated tools.
 * On 429 or 503 it waits as `Retry-After` asks (5 s when absent) and tries again.
 *
 * @throws {Error} On another error status, or when every retry was throttled.
 */
export async function fetchWithRetry(
	url: string,
	init: RequestInit = {},
	{
		retries = 5,
		wait = sleep
	}: {
		retries?: number;
		wait?: (milliseconds: number) => Promise<unknown>;
	} = {}
): Promise<Response> {
	const headers = new Headers(init.headers);
	headers.set('User-Agent', wikimediaUserAgent);
	for (let attempt = 0; ; attempt++) {
		const response = await fetch(url, { ...init, headers });
		if (response.ok) {
			return response;
		}
		if (!retryStatuses.has(response.status) || attempt >= retries) {
			throw new Error(
				`Request to ${url} failed with status ${response.status}`
			);
		}
		await wait(retryDelayMilliseconds(response));
	}
}
