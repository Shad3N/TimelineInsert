import sharp from 'sharp';

import { cardImageSize } from '@/const';

/** Crops an image to 4:3 toward its most detailed region and encodes it as the card WebP. */
export function toCardWebp(image: Buffer): Promise<Buffer> {
	return sharp(image)
		.resize(cardImageSize.width, cardImageSize.height, {
			fit: 'cover',
			position: 'attention'
		})
		.webp({ quality: 80 })
		.toBuffer();
}
