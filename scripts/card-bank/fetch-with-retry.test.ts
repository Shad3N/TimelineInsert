import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchWithRetry } from './fetch-with-retry';

afterEach(() => {
	vi.unstubAllGlobals();
	vi.useRealTimers();
});

describe('fetchWithRetry', () => {
	it('waits Retry-After seconds after a 429 and retries', async () => {
		vi.useFakeTimers();
		const fetchMock = vi
			.fn()
			.mockResolvedValueOnce(
				new Response('', { status: 429, headers: { 'Retry-After': '1' } })
			)
			.mockResolvedValueOnce(new Response('ok'));
		vi.stubGlobal('fetch', fetchMock);

		const pending = fetchWithRetry('https://example.org/');
		await vi.advanceTimersByTimeAsync(999);
		expect(fetchMock).toHaveBeenCalledTimes(1);
		await vi.advanceTimersByTimeAsync(1);
		const response = await pending;

		expect(await response.text()).toBe('ok');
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
		vi.useFakeTimers();
		vi.stubGlobal(
			'fetch',
			vi.fn(
				async () =>
					new Response('', { status: 503, headers: { 'Retry-After': '1' } })
			)
		);
		const pending = fetchWithRetry('https://example.org/');
		const assertion = expect(pending).rejects.toThrow(/503/);
		await vi.advanceTimersByTimeAsync(10_000);
		await assertion;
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
