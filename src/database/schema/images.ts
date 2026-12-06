import { sql } from 'drizzle-orm';
import { blob, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

/**
 * Card images as WebP bytes with their credit. The app reads them only through
 * `getCardImageUrl`, so the bytes can move to an object store later.
 */
export const images = sqliteTable('images', {
	id: text().primaryKey(),
	data: blob({ mode: 'buffer' }).notNull(),
	author: text().notNull(),
	license: text().notNull(),
	sourceUrl: text('source_url').notNull(),
	commonsFile: text('commons_file').notNull().unique(),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
	updatedAt: integer('updated_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`)
});
