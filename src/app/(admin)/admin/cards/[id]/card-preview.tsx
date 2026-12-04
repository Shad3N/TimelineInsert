import Image from 'next/image';

import type { CardDetail } from '@/admin/cards/queries';
import { formatCardDate } from '@/card-bank/format';
import { getCardImageUrl } from '@/card-bank/image-url';
import { PaperCard } from '@/components/paper-card';
import type { UUID } from '@/types';

/** The card as a player sees it once placed: image, date, title, description and credit. */
export function CardPreview({ card }: { card: CardDetail }) {
	return (
		<PaperCard raised>
			<div className="flex flex-col gap-3">
				{card.imageId ? (
					<Image
						src={getCardImageUrl(card.imageId as UUID)}
						alt={card.title}
						width={640}
						height={480}
						className="aspect-[4/3] w-full object-cover"
						priority
					/>
				) : (
					<div className="bg-paper aspect-[4/3] w-full" />
				)}
				<p className="font-display text-accent text-2xl">
					{formatCardDate({
						year: card.year,
						...(card.month !== null && { month: card.month }),
						...(card.day !== null && { day: card.day }),
						precision: card.precision,
						approximate: card.approximate
					})}
				</p>
				<p className="font-display text-xl">{card.title}</p>
				{card.description && (
					<p className="text-ink-muted text-sm">{card.description}</p>
				)}
				{card.image && (
					<p className="text-ink-muted text-xs">
						Image:{' '}
						<a href={card.image.sourceUrl} className="underline">
							{card.image.author}
						</a>
						, {card.image.license}
					</p>
				)}
			</div>
		</PaperCard>
	);
}
