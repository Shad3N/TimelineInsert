import { eq } from 'drizzle-orm';
import type { NextRequest } from 'next/server';

import { database } from '@/database/client';
import { images } from '@/database/schema';

const uuidPattern =
	/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Serves a card image. Images never change under one id, so browsers and the CDN may keep them for a year. */
export async function GET(
	_request: NextRequest,
	context: RouteContext<'/api/images/[id]'>
) {
	const { id } = await context.params;
	if (!uuidPattern.test(id)) {
		return new Response(null, { status: 404 });
	}
	const [image] = await database
		.select({ data: images.data })
		.from(images)
		.where(eq(images.id, id));
	if (!image) {
		return new Response(null, { status: 404 });
	}
	return new Response(new Uint8Array(image.data), {
		headers: {
			'Content-Type': 'image/webp',
			'Cache-Control': 'public, max-age=31536000, immutable'
		}
	});
}
