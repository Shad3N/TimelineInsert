import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchCommonsImage } from './commons';

afterEach(() => {
	vi.unstubAllGlobals();
});

function stubImageInfo(extmetadata: Record<string, { value: string }>) {
	const fetchMock = vi.fn(
		async (_url: string) =>
			new Response(
				JSON.stringify({
					query: {
						pages: [
							{
								title: 'File:Napoléon 1812.jpg',
								imageinfo: [
									{
										thumburl: 'https://upload.wikimedia.org/thumb/960px-N.jpg',
										descriptionurl:
											'https://commons.wikimedia.org/wiki/File:Napol%C3%A9on_1812.jpg',
										extmetadata
									}
								]
							}
						]
					}
				})
			)
	);
	vi.stubGlobal('fetch', fetchMock);
	return fetchMock;
}

describe('fetchCommonsImage', () => {
	it('reads the author without HTML and the licence', async () => {
		stubImageInfo({
			Artist: {
				value:
					'<a href="//en.wikipedia.org/wiki/Jacques-Louis_David">Jacques-Louis   David</a>'
			},
			LicenseShortName: { value: 'Public domain' }
		});
		expect(await fetchCommonsImage('Napoléon 1812.jpg')).toEqual({
			thumbUrl: 'https://upload.wikimedia.org/thumb/960px-N.jpg',
			author: 'Jacques-Louis David',
			license: 'Public domain',
			sourceUrl:
				'https://commons.wikimedia.org/wiki/File:Napol%C3%A9on_1812.jpg'
		});
	});

	it('credits an unknown author when the field is missing or says unknown', async () => {
		stubImageInfo({ LicenseShortName: { value: 'Public domain' } });
		expect((await fetchCommonsImage('A.jpg'))?.author).toBe('Unknown author');
		stubImageInfo({
			Artist: { value: 'Unknown authorUnknown author' },
			LicenseShortName: { value: 'Public domain' }
		});
		expect((await fetchCommonsImage('A.jpg'))?.author).toBe('Unknown author');
	});

	it('refuses a non-free file', async () => {
		stubImageInfo({
			Artist: { value: 'Someone' },
			LicenseShortName: { value: 'Fair use' },
			NonFree: { value: 'true' }
		});
		expect(await fetchCommonsImage('A.jpg')).toBeNull();
	});

	it('refuses a file without a licence', async () => {
		stubImageInfo({ Artist: { value: 'Someone' } });
		expect(await fetchCommonsImage('A.jpg')).toBeNull();
	});

	it('asks for the file title encoded once, at width 960', async () => {
		const fetchMock = stubImageInfo({
			LicenseShortName: { value: 'CC BY-SA 4.0' }
		});
		await fetchCommonsImage('Napoléon 1812.jpg');
		const url = new URL(String(fetchMock.mock.calls[0]?.[0]));
		expect(url.searchParams.get('titles')).toBe('File:Napoléon 1812.jpg');
		expect(url.searchParams.get('iiurlwidth')).toBe('960');
	});
});
