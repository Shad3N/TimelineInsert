import type { UUID } from '@/types';

/**
 * URL of a card image. The only place the app builds one: moving images to an object
 * store such as Vercel Blob means changing this function and the route behind it.
 */
export function getCardImageUrl(imageId: UUID): string {
	return `/api/images/${imageId}`;
}
