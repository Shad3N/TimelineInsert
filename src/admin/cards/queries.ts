import {
	and,
	asc,
	count,
	desc,
	eq,
	gte,
	isNotNull,
	isNull,
	lt,
	type SQL,
	sql
} from 'drizzle-orm';

import { type CardFilters, pageSize } from '@/admin/cards/filters';
import type { Area } from '@/card-bank/areas';
import { eraYearRange } from '@/card-bank/format';
import { cards, images } from '@/database/schema';
import type { AppDatabase } from '@/database/test-database';
import type { TimelineDate, UUID } from '@/types';

export type CardListRow = {
	id: UUID;
	title: string;
	date: TimelineDate;
	area: Area;
	sitelinks: number;
	imageId: string | null;
	retired: boolean;
};

const uuidPattern =
	/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * A LIKE pattern matching the text anywhere, with its wildcards taken literally. Both sides
 * are lowered in SQL, so a title and a search typed alike always match.
 */
function containsPattern(text: string): string {
	return `%${text.replaceAll(/[!%_]/g, character => `!${character}`)}%`;
}

function filterConditions(filters: CardFilters): SQL[] {
	const conditions: SQL[] = [];
	if (filters.q) {
		conditions.push(
			sql`lower(${cards.title}) like lower(${containsPattern(filters.q)}) escape '!'`
		);
	}
	if (filters.area) {
		conditions.push(eq(cards.area, filters.area));
	}
	if (filters.era) {
		const { from, to } = eraYearRange(filters.era);
		if (from !== null) {
			conditions.push(gte(cards.year, from));
		}
		if (to !== null) {
			conditions.push(lt(cards.year, to));
		}
	}
	if (filters.status === 'active') {
		conditions.push(isNull(cards.retiredAt));
	} else if (filters.status === 'retired') {
		conditions.push(isNotNull(cards.retiredAt));
	}
	return conditions;
}

function sortOrder(sort: CardFilters['sort']): SQL[] {
	switch (sort) {
		case 'date':
			return [
				asc(cards.year),
				sql`coalesce(${cards.month}, 0)`,
				sql`coalesce(${cards.day}, 0)`,
				asc(cards.title),
				asc(cards.id)
			];
		case 'title':
			return [sql`lower(${cards.title})`, asc(cards.id)];
		case 'updated':
			return [desc(cards.updatedAt), asc(cards.title), asc(cards.id)];
		default:
			return [desc(cards.sitelinks), asc(cards.title), asc(cards.id)];
	}
}

/** One page of cards matching the filters, and how many match in all. */
export async function listCards(
	database: AppDatabase,
	filters: CardFilters
): Promise<{ rows: CardListRow[]; total: number }> {
	const where = and(...filterConditions(filters));
	const [totalRow] = await database
		.select({ total: count() })
		.from(cards)
		.where(where);
	const rows = await database
		.select()
		.from(cards)
		.where(where)
		.orderBy(...sortOrder(filters.sort))
		.limit(pageSize)
		.offset((filters.page - 1) * pageSize);
	return {
		total: totalRow?.total ?? 0,
		rows: rows.map(row => ({
			id: row.id,
			title: row.title,
			date: {
				year: row.year,
				...(row.month !== null && { month: row.month }),
				...(row.day !== null && { day: row.day }),
				precision: row.precision,
				approximate: row.approximate
			},
			area: row.area,
			sitelinks: row.sitelinks,
			imageId: row.imageId,
			retired: row.retiredAt !== null
		}))
	};
}

export type CardDetail = typeof cards.$inferSelect & {
	image: {
		author: string;
		license: string;
		sourceUrl: string;
		commonsFile: string;
	} | null;
};

/** A card with its image credit, or `null` when there is no card with that id. */
export async function getCard(
	database: AppDatabase,
	id: string
): Promise<CardDetail | null> {
	if (!uuidPattern.test(id)) {
		return null;
	}
	const [row] = await database
		.select({
			card: cards,
			image: {
				author: images.author,
				license: images.license,
				sourceUrl: images.sourceUrl,
				commonsFile: images.commonsFile
			}
		})
		.from(cards)
		.leftJoin(images, eq(cards.imageId, images.id))
		.where(eq(cards.id, id as UUID));
	return row ? { ...row.card, image: row.image } : null;
}
