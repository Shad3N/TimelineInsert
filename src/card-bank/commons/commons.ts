import { z } from 'zod';

import type { FetchRetryOptions } from './fetch-with-retry';
import { mediawikiGet } from './mediawiki';

/** Thumbnail width to download; one of Wikimedia's standard widths. */
export const thumbnailWidth = 960;

export type CommonsImage = {
	thumbUrl: string;
	author: string;
	license: string;
	sourceUrl: string;
};

const metadataValueSchema = z.object({ value: z.unknown() }).optional();

const imageInfoResponseSchema = z.object({
	query: z
		.object({
			pages: z.array(
				z.object({
					imageinfo: z
						.array(
							z.object({
								thumburl: z.string().optional(),
								url: z.string().optional(),
								descriptionurl: z.string(),
								extmetadata: z
									.object({
										Artist: metadataValueSchema,
										LicenseShortName: metadataValueSchema,
										NonFree: metadataValueSchema
									})
									.optional()
							})
						)
						.optional()
				})
			)
		})
		.optional()
});

const unknownAuthor = 'Unknown author';

/** Author as plain text: HTML tags removed, whitespace collapsed. */
function plainAuthor(html: unknown): string {
	const text =
		typeof html === 'string'
			? html
					.replaceAll(/<[^>]*>/g, ' ')
					.replaceAll(/&nbsp;/g, ' ')
					.replaceAll(/&amp;/g, '&')
					.replaceAll(/\s+/g, ' ')
					.trim()
			: '';
	return text === '' || /^(unknown( author)?\s*)+$/i.test(text)
		? unknownAuthor
		: text;
}

/**
 * Thumbnail URL and credit of a Commons file.
 *
 * @returns `null` when the file is not freely licensed or is missing.
 */
export async function fetchCommonsImage(
	fileName: string,
	fetchOptions: FetchRetryOptions = {}
): Promise<CommonsImage | null> {
	const { query } = imageInfoResponseSchema.parse(
		await mediawikiGet(
			'commons.wikimedia.org',
			{
				action: 'query',
				titles: `File:${fileName}`,
				prop: 'imageinfo',
				iiprop: 'url|extmetadata',
				iiurlwidth: String(thumbnailWidth)
			},
			fetchOptions
		)
	);
	const info = query?.pages[0]?.imageinfo?.[0];
	const metadata = info?.extmetadata;
	const license = metadata?.LicenseShortName?.value;
	const thumbUrl = info?.thumburl ?? info?.url;
	if (
		!info ||
		!thumbUrl ||
		typeof license !== 'string' ||
		license.trim() === '' ||
		String(metadata?.NonFree?.value).toLowerCase() === 'true'
	) {
		return null;
	}
	return {
		thumbUrl,
		author: plainAuthor(metadata?.Artist?.value),
		license: license.trim(),
		sourceUrl: info.descriptionurl
	};
}
