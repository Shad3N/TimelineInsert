import { z } from 'zod';

import { type Area, areas } from '@/card-bank/areas';
import { type Era, eras } from '@/card-bank/format';

export const cardStatuses = ['active', 'retired', 'all'] as const;
export const cardSorts = ['sitelinks', 'date', 'title', 'updated'] as const;

export type CardFilters = {
	/** Text the title must contain, case-insensitively. */
	q: string;
	area: Area | null;
	era: Era | null;
	status: (typeof cardStatuses)[number];
	sort: (typeof cardSorts)[number];
	page: number;
};

export const pageSize = 25;

export const maxSearchLength = 100;

/** The search text as the list reads it: trimmed and cut to `maxSearchLength`. */
export function normalizeSearch(text: string): string {
	return text.trim().slice(0, maxSearchLength);
}

export const defaultCardFilters: CardFilters = {
	q: '',
	area: null,
	era: null,
	status: 'active',
	sort: 'sitelinks',
	page: 1
};

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
	return Array.isArray(value) ? value[0] : value;
}

/** Reads a value with a schema, or falls back when it is missing or invalid. */
function read<T>(schema: z.ZodType<T>, value: unknown, fallback: T): T {
	const result = schema.safeParse(value);
	return result.success ? result.data : fallback;
}

/** The list filters in a page's search parameters; anything invalid falls back to its default. */
export function parseCardFilters(searchParams: SearchParams): CardFilters {
	return {
		q: normalizeSearch(first(searchParams['q']) ?? ''),
		area: read(z.enum(areas), first(searchParams['area']), null),
		era: read(z.enum(eras), first(searchParams['era']), null),
		status: read(
			z.enum(cardStatuses),
			first(searchParams['status']),
			defaultCardFilters.status
		),
		sort: read(
			z.enum(cardSorts),
			first(searchParams['sort']),
			defaultCardFilters.sort
		),
		page: read(
			z.coerce.number().int().min(1),
			first(searchParams['page']),
			defaultCardFilters.page
		)
	};
}

/** A query string for the filters, without the default values; empty when all are defaults. */
export function cardFiltersToSearch(filters: Partial<CardFilters>): string {
	const params = new URLSearchParams();
	for (const key of Object.keys(defaultCardFilters) as (keyof CardFilters)[]) {
		const value = filters[key];
		if (
			value !== undefined &&
			value !== null &&
			value !== '' &&
			value !== defaultCardFilters[key]
		) {
			params.set(key, String(value));
		}
	}
	const search = params.toString();
	return search ? `?${search}` : '';
}
