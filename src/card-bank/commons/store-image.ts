import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';

import { toCardWebp } from '@/card-bank/commons/card-image';
import {
	type CommonsImage,
	fetchCommonsImage
} from '@/card-bank/commons/commons';
import {
	type FetchRetryOptions,
	fetchWithRetry,
	ThrottledError
} from '@/card-bank/commons/fetch-with-retry';
import { runWithRetry } from '@/card-bank/commons/run-with-retry';
import { images } from '@/database/schema';
import type { AppDatabase } from '@/database/test-database';
import type { UUID } from '@/types';

/** How hard to try: `retry` repeats a failed download, `fetch` waits out Wikimedia throttling. */
export type DownloadPolicy = {
	retry?: Parameters<typeof runWithRetry>[1];
	fetch?: FetchRetryOptions;
};

/**
 * Policy for downloads during a request: one attempt and no waiting on throttling, so an
 * admin waits seconds, not minutes. The import script passes `{}`, the long defaults, instead.
 */
export const requestDownloadPolicy: DownloadPolicy = {
	retry: { attempts: 1 },
	fetch: { retries: 0 }
};

/**
 * Downloads a Commons file with its credit and converts it to the card WebP.
 *
 * @returns `null` when the file is not freely licensed or does not exist.
 * @throws {ThrottledError} When Wikimedia throttles longer than the policy waits.
 */
export async function downloadCardImage(
	file: string,
	{ retry, fetch }: DownloadPolicy = requestDownloadPolicy
): Promise<{ image: CommonsImage; webp: Buffer } | null> {
	const image = await runWithRetry(() => fetchCommonsImage(file, fetch), retry);
	if (!image) {
		return null;
	}
	const webp = await runWithRetry(async () => {
		const response = await fetchWithRetry(image.thumbUrl, {}, fetch);
		return await toCardWebp(Buffer.from(await response.arrayBuffer()));
	}, retry);
	return { image, webp };
}

export type StoredImage =
	| { imageId: UUID }
	| { error: 'not-free' | 'download-failed' }
	| { error: 'throttled'; retryAfterSeconds: number };

/**
 * The stored image of a Commons file: an image already stored with the same file is
 * reused, otherwise the file is downloaded, converted and stored.
 */
export async function storeCardImage(
	database: AppDatabase,
	file: string,
	download: (file: string) => ReturnType<typeof downloadCardImage> = file =>
		downloadCardImage(file)
): Promise<StoredImage> {
	const [existing] = await database
		.select({ id: images.id })
		.from(images)
		.where(eq(images.commonsFile, file));
	if (existing) {
		return { imageId: existing.id as UUID };
	}
	let result: Awaited<ReturnType<typeof downloadCardImage>>;
	try {
		result = await download(file);
	} catch (err) {
		return err instanceof ThrottledError
			? { error: 'throttled', retryAfterSeconds: err.retryAfterSeconds }
			: { error: 'download-failed' };
	}
	if (!result) {
		return { error: 'not-free' };
	}
	const imageId = randomUUID();
	await database.insert(images).values({
		id: imageId,
		data: result.webp,
		author: result.image.author,
		license: result.image.license,
		sourceUrl: result.image.sourceUrl,
		commonsFile: file
	});
	return { imageId };
}
