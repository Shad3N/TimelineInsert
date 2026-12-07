import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

import { cardFiltersToSearch, parseCardFilters } from '@/admin/cards/filters';
import { getCard } from '@/admin/cards/queries';
import { formatCardDate } from '@/card-bank/format';
import { getWikipediaUrl } from '@/card-bank/wikipedia-url';
import { PaperCard } from '@/components/surfaces/paper-card';
import { database } from '@/database/client';

import { CardEditForm } from './card-edit-form';
import { CardPreview } from './card-preview';
import { RetireButton } from './retire-button';

export async function generateMetadata({
	params
}: PageProps<'/admin/cards/[id]'>): Promise<Metadata> {
	const card = await getCard(database, (await params).id);
	return { title: card?.title ?? 'Card not found' };
}

function Fact({
	label,
	children
}: {
	label: string;
	children: React.ReactNode;
}) {
	return (
		<div className="flex flex-wrap gap-x-2">
			<dt className="text-ink-muted">{label}</dt>
			<dd>{children}</dd>
		</div>
	);
}

async function CardDetail({
	params,
	searchParams
}: PageProps<'/admin/cards/[id]'>) {
	const card = await getCard(database, (await params).id);
	if (!card) {
		notFound();
	}
	const back = `/admin/cards${cardFiltersToSearch(parseCardFilters(await searchParams))}`;
	const dateSource =
		card.dateSource.type === 'item'
			? card.dateSource.property
			: `${card.dateSource.statementProperty} → ${card.dateSource.qualifierProperty}`;
	return (
		<div className="flex flex-col gap-6">
			<Link href={back} className="font-display text-sm">
				‹ Back to the list
			</Link>
			<div className="flex flex-wrap items-baseline justify-between gap-4">
				<h1 className="font-display text-4xl">{card.title}</h1>
				{card.retiredAt && (
					<span className="text-accent font-display uppercase">retired</span>
				)}
			</div>
			<div className="grid gap-8 md:grid-cols-[20rem_1fr]">
				<CardPreview card={card} />
				<div className="flex flex-col gap-6">
					<PaperCard>
						<CardEditForm
							id={card.id}
							defaults={{
								title: card.title,
								area: card.area,
								commonsFile: card.image?.commonsFile ?? ''
							}}
						/>
					</PaperCard>
					<PaperCard>
						<dl className="flex flex-col gap-1 text-sm">
							<Fact label="Date">
								{formatCardDate({
									year: card.year,
									...(card.month !== null && { month: card.month }),
									...(card.day !== null && { day: card.day }),
									precision: card.precision,
									approximate: card.approximate
								})}
							</Fact>
							<Fact label="Wikidata">
								<a
									href={`https://www.wikidata.org/wiki/${card.wikidataItem}`}
									className="underline"
								>
									{card.wikidataItem}
								</a>{' '}
								({dateSource})
							</Fact>
							{card.wikipediaTitle && (
								<Fact label="Wikipedia">
									<a
										href={getWikipediaUrl(card.wikipediaTitle)}
										className="underline"
									>
										{card.wikipediaTitle.replaceAll('_', ' ')}
									</a>
								</Fact>
							)}
							<Fact label="Sitelinks">{card.sitelinks}</Fact>
							<Fact label="Changed">
								{card.updatedAt.toLocaleString('en-GB')}
							</Fact>
						</dl>
						<div className="mt-4">
							<RetireButton id={card.id} retired={card.retiredAt !== null} />
						</div>
					</PaperCard>
				</div>
			</div>
		</div>
	);
}

export default function CardPage(props: PageProps<'/admin/cards/[id]'>) {
	return (
		<Suspense fallback={<p className="text-ink-muted">Loading the card…</p>}>
			<CardDetail {...props} />
		</Suspense>
	);
}
