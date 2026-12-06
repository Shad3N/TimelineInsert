import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchWithRetry, ThrottledError } from './fetch-with-retry';

afterEach(() => {
	vi.unstubAllGlobals();
	vi.useRealTimers();
});

function throttled(status: number, retryAfter = '1'): Response {
	return new Response('', { status, headers: { 'Retry-After': retryAfter } });
}

describe('fetchWithRetry', () => {
	it('waits Retry-After seconds after a 429 and retries', async () => {
		const fetchMock = vi
			.fn()
			.mockResolvedValueOnce(throttled(429))
			.mockResolvedValueOnce(new Response('ok'));
		vi.stubGlobal('fetch', fetchMock);
		const wait = vi.fn(async () => {});

		const response = await fetchWithRetry('https://example.org/', {}, { wait });

		expect(await response.text()).toBe('ok');
		expect(wait).toHaveBeenCalledExactlyOnceWith(1000);
		expect(fetchMock).toHaveBeenCalledTimes(2);
	});

	it('sends the project User-Agent', async () => {
		const fetchMock = vi.fn().mockResolvedValue(new Response('ok'));
		vi.stubGlobal('fetch', fetchMock);
		await fetchWithRetry('https://example.org/');
		const headers = new Headers(fetchMock.mock.calls[0]?.[1]?.headers);
		expect(headers.get('User-Agent')).toContain('TimelineInsert');
	});

	it('gives up after five retries', async () => {
		const fetchMock = vi.fn(async () => throttled(503));
		vi.stubGlobal('fetch', fetchMock);
		const wait = vi.fn(async () => {});

		await expect(
			fetchWithRetry('https://example.org/', {}, { wait })
		).rejects.toThrow(/503/);
		expect(fetchMock).toHaveBeenCalledTimes(6);
	});

	it('reports throttling with the asked delay once retries run out', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => throttled(503, '7'))
		);

		const error = await fetchWithRetry(
			'https://example.org/',
			{},
			{ retries: 1, wait: async () => {} }
		).catch((err: unknown) => err);

		expect(error).toBeInstanceOf(ThrottledError);
		expect(error).toMatchObject({ retryAfterSeconds: 7 });
	});

	it('does not wait longer than maxWaitSeconds', async () => {
		const fetchMock = vi.fn(async () => throttled(429, '600'));
		vi.stubGlobal('fetch', fetchMock);
		const wait = vi.fn(async () => {});

		const error = await fetchWithRetry(
			'https://example.org/',
			{},
			{ wait, maxWaitSeconds: 60 }
		).catch((err: unknown) => err);

		expect(error).toBeInstanceOf(ThrottledError);
		expect(error).toMatchObject({ retryAfterSeconds: 600 });
		expect(wait).not.toHaveBeenCalled();
		expect(fetchMock).toHaveBeenCalledTimes(1);
	});

	it('reads Retry-After given as a date', async () => {
		vi.useFakeTimers({ toFake: ['Date'] });
		vi.setSystemTime(new Date('2026-12-06T10:00:00Z'));
		vi.stubGlobal(
			'fetch',
			vi
				.fn()
				.mockResolvedValueOnce(throttled(429, 'Sun, 06 Dec 2026 10:00:30 GMT'))
				.mockResolvedValueOnce(new Response('ok'))
		);
		const wait = vi.fn(async () => {});

		await fetchWithRetry('https://example.org/', {}, { wait });

		expect(wait).toHaveBeenCalledExactlyOnceWith(30_000);
	});

	it('throws on another error status without retrying', async () => {
		const fetchMock = vi
			.fn()
			.mockResolvedValue(new Response('', { status: 404 }));
		vi.stubGlobal('fetch', fetchMock);
		await expect(fetchWithRetry('https://example.org/')).rejects.toThrow(/404/);
		expect(fetchMock).toHaveBeenCalledTimes(1);
	});
});
