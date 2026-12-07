import Image from 'next/image';
import Link from 'next/link';

import {
	type CardFilters,
	cardFiltersToSearch,
	pageSize,
	parseCardFilters
} from '@/admin/cards/filters';
import { listCards } from '@/admin/cards/queries';
import { formatCardDate } from '@/card-bank/format';
import { getCardImageUrl } from '@/card-bank/image-url';
import { InkTable } from '@/components/surfaces/ink-table';
import { PaperCard } from '@/components/surfaces/paper-card';
import { database } from '@/database/client';
import type { UUID } from '@/types';

function Pagination({
	filters,
	total
}: {
	filters: CardFilters;
	total: number;
}) {
	const pages = Math.max(1, Math.ceil(total / pageSize));
	if (pages === 1) {
		return null;
	}
	const shown = [
		...new Set([1, filters.page - 1, filters.page, filters.page + 1, pages])
	]
		.filter(page => page >= 1 && page <= pages)
		.toSorted((first, second) => first - second);
	const link = (page: number) =>
		`/admin/cards${cardFiltersToSearch({ ...filters, page })}`;
	return (
		<nav
			aria-label="Pages"
			className="font-display flex flex-wrap items-center gap-3"
		>
			{filters.page > 1 && (
				<Link href={link(filters.page - 1)}>‹ Previous</Link>
			)}
			{shown.map((page, index) => (
				<span key={page} className="flex items-center gap-3">
					{index > 0 && page - (shown[index - 1] ?? page) > 1 && (
						<span className="text-ink-muted">…</span>
					)}
					{page === filters.page ? (
						<span aria-current="page" className="text-accent underline">
							{page}
						</span>
					) : (
						<Link href={link(page)}>{page}</Link>
					)}
				</span>
			))}
			{filters.page < pages && (
				<Link href={link(filters.page + 1)}>Next ›</Link>
			)}
		</nav>
	);
}

/** The cards matching the filters in the URL, one page at a time. */
export async function CardResults({
	searchParams
}: {
	searchParams: PageProps<'/admin/cards'>['searchParams'];
}) {
	const filters = parseCardFilters(await searchParams);
	const { rows, total } = await listCards(database, filters);
	const back = cardFiltersToSearch(filters);
	return (
		<PaperCard>
			<div className="flex flex-col gap-4">
				<p className="text-ink-muted text-sm">
					{total} {total === 1 ? 'card' : 'cards'}
				</p>
				{rows.length === 0 ? (
					<p>No cards match these filters.</p>
				) : (
					<InkTable
						columns={['', 'Title', 'Date', 'Area', 'Sitelinks']}
						rows={rows.map(row => [
							row.imageId ? (
								<Image
									key="image"
									src={getCardImageUrl(row.imageId as UUID)}
									alt=""
									width={64}
									height={48}
									className="h-12 w-16 object-cover"
								/>
							) : null,
							<span key="title" className="flex flex-wrap items-center gap-2">
								<Link
									href={`/admin/cards/${row.id}${back}`}
									className="underline-offset-2 hover:underline"
								>
									{row.title}
								</Link>
								{row.retired && (
									<span className="text-accent font-display text-xs uppercase">
										retired
									</span>
								)}
							</span>,
							formatCardDate(row.date),
							row.area,
							row.sitelinks
						])}
					/>
				)}
				<Pagination filters={filters} total={total} />
			</div>
		</PaperCard>
	);
}

export function CardResultsSkeleton() {
	return (
		<PaperCard>
			<p className="text-ink-muted">Loading cards…</p>
		</PaperCard>
	);
}
