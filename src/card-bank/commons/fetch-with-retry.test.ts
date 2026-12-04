import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchWithRetry } from './fetch-with-retry';

afterEach(() => {
	vi.unstubAllGlobals();
});

function throttled(status: number): Response {
	return new Response('', { status, headers: { 'Retry-After': '1' } });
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

	it('throws on another error status without retrying', async () => {
		const fetchMock = vi
			.fn()
			.mockResolvedValue(new Response('', { status: 404 }));
		vi.stubGlobal('fetch', fetchMock);
		await expect(fetchWithRetry('https://example.org/')).rejects.toThrow(/404/);
		expect(fetchMock).toHaveBeenCalledTimes(1);
	});
});
