import type { Metadata } from 'next';
import { Suspense } from 'react';

import { parseCardFilters } from '@/admin/cards/filters';

import { CardFilterBar } from './card-filter-bar';
import { CardResults, CardResultsSkeleton } from './card-results';

export const metadata: Metadata = { title: 'Card admin' };

async function FilterBar({
	searchParams
}: {
	searchParams: PageProps<'/admin/cards'>['searchParams'];
}) {
	const filters = parseCardFilters(await searchParams);
	return <CardFilterBar key={filters.q} filters={filters} />;
}

export default function CardsPage({ searchParams }: PageProps<'/admin/cards'>) {
	return (
		<div className="flex flex-col gap-6">
			<h1 className="font-display text-4xl">Cards</h1>
			<Suspense>
				<FilterBar searchParams={searchParams} />
			</Suspense>
			<Suspense fallback={<CardResultsSkeleton />}>
				<CardResults searchParams={searchParams} />
			</Suspense>
		</div>
	);
}
