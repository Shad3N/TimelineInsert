import { setTimeout as sleep } from 'node:timers/promises';

import { wikimediaUserAgent } from '@/const';

const retryStatuses = new Set([429, 503]);

const defaultRetryAfterSeconds = 5;

/** Wikimedia throttled the request and asked to wait longer than the caller allows. */
export class ThrottledError extends Error {
	constructor(
		url: string,
		readonly status: number,
		readonly retryAfterSeconds: number
	) {
		super(
			`Request to ${url} failed with status ${status}, retry after ${retryAfterSeconds} s`
		);
		this.name = 'ThrottledError';
	}
}

/** Seconds `Retry-After` asks for, given as seconds or as a date; 5 s when absent or invalid. */
function retryAfterSeconds(response: Response): number {
	const header = response.headers.get('Retry-After');
	const seconds = Number(header);
	if (header !== null && Number.isFinite(seconds) && seconds > 0) {
		return seconds;
	}
	const date = header === null ? Number.NaN : Date.parse(header);
	return Number.isFinite(date) && date > Date.now()
		? Math.ceil((date - Date.now()) / 1000)
		: defaultRetryAfterSeconds;
}

export type FetchRetryOptions = {
	/** Retries after a 429 or 503 response. */
	retries?: number;
	/** Longest `Retry-After` to wait out; a longer one fails at once. */
	maxWaitSeconds?: number;
	wait?: (milliseconds: number) => Promise<unknown>;
};

/**
 * Fetches with the project User-Agent, as Wikimedia asks of automated tools.
 * On 429 or 503 it waits as `Retry-After` asks (5 s when absent) and tries again.
 *
 * @throws {ThrottledError} When every retry was throttled, or the server asked to wait
 * longer than `maxWaitSeconds`.
 * @throws {Error} On another error status.
 */
export async function fetchWithRetry(
	url: string,
	init: RequestInit = {},
	{ retries = 5, maxWaitSeconds = 60, wait = sleep }: FetchRetryOptions = {}
): Promise<Response> {
	const headers = new Headers(init.headers);
	headers.set('User-Agent', wikimediaUserAgent);
	for (let attempt = 0; ; attempt++) {
		const response = await fetch(url, { ...init, headers });
		if (response.ok) {
			return response;
		}
		if (!retryStatuses.has(response.status)) {
			throw new Error(
				`Request to ${url} failed with status ${response.status}`
			);
		}
		const delaySeconds = retryAfterSeconds(response);
		if (attempt >= retries || delaySeconds > maxWaitSeconds) {
			throw new ThrottledError(url, response.status, delaySeconds);
		}
		await wait(delaySeconds * 1000);
	}
}
