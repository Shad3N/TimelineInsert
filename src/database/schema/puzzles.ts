import { sql } from 'drizzle-orm';
import {
	check,
	index,
	integer,
	sqliteTable,
	text,
	uniqueIndex
} from 'drizzle-orm/sqlite-core';

import { cards } from '@/database/schema/cards';
import { images } from '@/database/schema/images';
import type { Era } from '@/game/eras';
import type { PuzzleDifficulty } from '@/game/types';
import type { DatePrecision, UUID, WikidataId } from '@/types';

export const puzzles = sqliteTable(
	'puzzles',
	{
		id: text().$type<UUID>().primaryKey(),
		kind: text('kind', { enum: ['daily', 'weekly'] }).notNull(),
		status: text('status', {
			enum: ['draft', 'scheduled', 'published']
		})
			.notNull()
			.default('draft'),
		opensAt: integer('opens_at', { mode: 'timestamp_ms' }).notNull(),
		closesAt: integer('closes_at', { mode: 'timestamp_ms' }).notNull(),
		themeId: text('theme_id').$type<WikidataId>().notNull(),
		themeLabel: text('theme_label').notNull(),
		era: text('era', {
			enum: [
				'ancient',
				'medieval',
				'early-modern',
				'modern',
				'contemporary',
				'mixed'
			]
		})
			.$type<Era | 'mixed'>()
			.notNull(),
		yearOnly: integer('year_only', { mode: 'boolean' })
			.notNull()
			.default(false),
		difficulty: text('difficulty', {
			enum: ['easy', 'medium', 'hard']
		})
			.$type<PuzzleDifficulty>()
			.notNull(),
		createdAt: integer('created_at', { mode: 'timestamp_ms' })
			.notNull()
			.default(sql`(unixepoch() * 1000)`),
		updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
			.notNull()
			.default(sql`(unixepoch() * 1000)`)
	},
	table => [
		uniqueIndex('puzzles_kind_opens_at_key').on(table.kind, table.opensAt),
		index('puzzles_status_opens_at_idx').on(table.status, table.opensAt),
		check('puzzles_kind_check', sql`${table.kind} IN ('daily', 'weekly')`),
		check(
			'puzzles_status_check',
			sql`${table.status} IN ('draft', 'scheduled', 'published')`
		),
		check(
			'puzzles_closes_after_opens',
			sql`${table.closesAt} > ${table.opensAt}`
		)
	]
);

export const puzzleCards = sqliteTable(
	'puzzle_cards',
	{
		id: text().$type<UUID>().primaryKey(),
		puzzleId: text('puzzle_id')
			.$type<UUID>()
			.notNull()
			.references(() => puzzles.id, { onDelete: 'cascade' }),
		cardId: text('card_id')
			.$type<UUID>()
			.notNull()
			.references(() => cards.id, { onDelete: 'restrict' }),
		position: integer().notNull(),
		role: text('role', { enum: ['anchor', 'hand'] }).notNull(),
		title: text().notNull(),
		description: text(),
		summary: text(),
		year: integer().notNull(),
		month: integer(),
		day: integer(),
		precision: text().$type<DatePrecision>().notNull(),
		approximate: integer({ mode: 'boolean' }).notNull(),
		imageId: text('image_id')
			.$type<UUID>()
			.notNull()
			.references(() => images.id, { onDelete: 'restrict' }),
		imageAuthor: text('image_author').notNull(),
		imageLicense: text('image_license').notNull(),
		imageSourceUrl: text('image_source_url').notNull()
	},
	table => [
		uniqueIndex('puzzle_cards_puzzle_position_key').on(
			table.puzzleId,
			table.position
		),
		uniqueIndex('puzzle_cards_puzzle_card_key').on(
			table.puzzleId,
			table.cardId
		),
		uniqueIndex('puzzle_cards_one_anchor_key')
			.on(table.puzzleId)
			.where(sql`${table.role} = 'anchor'`),
		index('puzzle_cards_card_id_idx').on(table.cardId),
		check(
			'puzzle_cards_role_position_check',
			sql`(${table.role} = 'anchor' AND ${table.position} = 0) OR (${table.role} = 'hand' AND ${table.position} > 0)`
		),
		check(
			'puzzle_cards_precision_check',
			sql`${table.precision} IN ('billion-years', 'hundred-million-years', 'ten-million-years', 'million-years', 'hundred-thousand-years', 'ten-thousand-years', 'millennium', 'century', 'decade', 'year', 'month', 'day')`
		)
	]
);
