import sharp from 'sharp';
import { describe, expect, it } from 'vitest';

import { toCardWebp } from './card-image';

describe('toCardWebp', () => {
	it('crops and resizes any image to a 640×480 WebP', async () => {
		const wide = await sharp({
			create: {
				width: 1000,
				height: 300,
				channels: 3,
				background: { r: 200, g: 120, b: 40 }
			}
		})
			.png()
			.toBuffer();

		const metadata = await sharp(await toCardWebp(wide)).metadata();

		expect(metadata).toMatchObject({ width: 640, height: 480, format: 'webp' });
	});
});
