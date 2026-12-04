import { sql } from 'drizzle-orm';
import {
	integer,
	sqliteTable,
	text,
	uniqueIndex
} from 'drizzle-orm/sqlite-core';

import type { Area } from '@/card-bank/areas';
import { images } from '@/database/schema/images';
import type { CardDateSource, DatePrecision, UUID, WikidataId } from '@/types';

/**
 * The card bank. Every card is a Wikidata fact brought in by the import. Cards are never
 * deleted; a card that leaves the bank gets `retiredAt`.
 */
export const cards = sqliteTable(
	'cards',
	{
		id: text().$type<UUID>().primaryKey(),
		title: text().notNull(),
		/** Wikidata's one-line description of the item. */
		description: text(),
		/** Opening paragraph of the Wikipedia article, shown after the card is placed. */
		summary: text(),
		/** Historical numbering: negative is BCE, there is no year 0. */
		year: integer().notNull(),
		month: integer(),
		day: integer(),
		precision: text().$type<DatePrecision>().notNull(),
		approximate: integer({ mode: 'boolean' }).notNull().default(false),
		area: text().$type<Area>().notNull(),
		sitelinks: integer().notNull().default(0),
		wikidataItem: text('wikidata_item').$type<WikidataId>().notNull(),
		dateSource: text('date_source', { mode: 'json' })
			.$type<CardDateSource>()
			.notNull(),
		wikipediaTitle: text('wikipedia_title'),
		imageId: text('image_id').references(() => images.id),
		retiredAt: integer('retired_at', { mode: 'timestamp' }),
		createdAt: integer('created_at', { mode: 'timestamp' })
			.notNull()
			.default(sql`(unixepoch())`),
		updatedAt: integer('updated_at', { mode: 'timestamp' })
			.notNull()
			.default(sql`(unixepoch())`)
	},
	table => [
		uniqueIndex('cards_wikidata_key').on(table.wikidataItem, table.dateSource)
	]
);
