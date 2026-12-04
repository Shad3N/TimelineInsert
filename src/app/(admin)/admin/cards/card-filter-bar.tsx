'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';

import {
	type CardFilters,
	cardFiltersToSearch,
	cardSorts,
	cardStatuses,
	maxSearchLength,
	normalizeSearch
} from '@/admin/cards/filters';
import { areas } from '@/card-bank/areas';
import { eras } from '@/card-bank/format';
import { InkInput } from '@/components/ink-input';

const searchDelayMilliseconds = 300;

const labels = {
	status: { active: 'Active', retired: 'Retired', all: 'All' },
	sort: {
		sitelinks: 'Best known',
		date: 'Date',
		title: 'Title',
		updated: 'Recently changed'
	}
} as const;

function FilterSelect({
	label,
	value,
	options,
	onChange
}: {
	label: string;
	value: string;
	options: readonly { value: string; label: string }[];
	onChange: (value: string) => void;
}) {
	return (
		<label className="font-display flex flex-col gap-1 text-sm">
			{label}
			<select
				value={value}
				onChange={event => onChange(event.target.value)}
				className="border-rule bg-parchment border-b-2 px-1 py-1 font-sans text-base"
			>
				{options.map(option => (
					<option key={option.value} value={option.value}>
						{option.label}
					</option>
				))}
			</select>
		</label>
	);
}

/**
 * Filters of the card list; every change is written to the URL. The parent remounts it when
 * the search in the URL changes (Back, links), so the search box follows the URL.
 */
export function CardFilterBar({ filters }: { filters: CardFilters }) {
	const router = useRouter();
	const pathname = usePathname();
	const [isPending, startTransition] = useTransition();
	const [query, setQuery] = useState(filters.q);

	function apply(change: Partial<CardFilters>) {
		const search = cardFiltersToSearch({ ...filters, ...change, page: 1 });
		startTransition(() => router.replace(`${pathname}${search}`));
	}

	useEffect(() => {
		const q = normalizeSearch(query);
		if (q === filters.q) {
			return;
		}
		const timer = setTimeout(() => apply({ q }), searchDelayMilliseconds);
		return () => clearTimeout(timer);
	});

	const anyOption = { value: '', label: 'Any' };
	return (
		<div
			className={`flex flex-wrap items-end gap-6 transition-opacity ${isPending ? 'opacity-60' : ''}`}
			aria-busy={isPending}
		>
			<div className="min-w-56 flex-1">
				<InkInput
					label="Search titles"
					variant="underlined"
					value={query}
					maxLength={maxSearchLength}
					onChange={event => setQuery(event.target.value)}
				/>
			</div>
			<FilterSelect
				label="Area"
				value={filters.area ?? ''}
				options={[
					anyOption,
					...areas.map(area => ({ value: area, label: area }))
				]}
				onChange={area =>
					apply({ area: (area || null) as CardFilters['area'] })
				}
			/>
			<FilterSelect
				label="Era"
				value={filters.era ?? ''}
				options={[anyOption, ...eras.map(era => ({ value: era, label: era }))]}
				onChange={era => apply({ era: (era || null) as CardFilters['era'] })}
			/>
			<FilterSelect
				label="Status"
				value={filters.status}
				options={cardStatuses.map(status => ({
					value: status,
					label: labels.status[status]
				}))}
				onChange={status => apply({ status: status as CardFilters['status'] })}
			/>
			<FilterSelect
				label="Sort"
				value={filters.sort}
				options={cardSorts.map(sort => ({
					value: sort,
					label: labels.sort[sort]
				}))}
				onChange={sort => apply({ sort: sort as CardFilters['sort'] })}
			/>
		</div>
	);
}
