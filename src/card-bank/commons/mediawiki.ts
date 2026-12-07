import { type FetchRetryOptions, fetchWithRetry } from './fetch-with-retry';

export type MediawikiHost = 'en.wikipedia.org' | 'commons.wikimedia.org';

/** Calls the MediaWiki Action API of a Wikimedia site and returns the parsed JSON. */
export async function mediawikiGet(
	host: MediawikiHost,
	params: Record<string, string>,
	fetchOptions: FetchRetryOptions = {}
): Promise<unknown> {
	const url = new URL(`https://${host}/w/api.php`);
	for (const [name, value] of Object.entries({
		...params,
		format: 'json',
		formatversion: '2'
	})) {
		url.searchParams.set(name, value);
	}
	const response = await fetchWithRetry(url.toString(), {}, fetchOptions);
	return await response.json();
}
