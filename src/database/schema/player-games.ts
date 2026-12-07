import { sql } from 'drizzle-orm';
import {
	check,
	index,
	integer,
	sqliteTable,
	text,
	uniqueIndex
} from 'drizzle-orm/sqlite-core';

import { user } from '@/database/schema/auth';
import { puzzleCards, puzzles } from '@/database/schema/puzzles';
import type { ScoreBreakdown } from '@/game/types';
import type { UUID } from '@/types';

export const playerGames = sqliteTable(
	'player_games',
	{
		id: text().$type<UUID>().primaryKey(),
		playerId: text('player_id').references(() => user.id, {
			onDelete: 'set null'
		}),
		playerType: text('player_type', { enum: ['guest', 'account'] }).notNull(),
		puzzleId: text('puzzle_id')
			.$type<UUID>()
			.notNull()
			.references(() => puzzles.id, { onDelete: 'restrict' }),
		status: text('status', { enum: ['in_progress', 'completed'] })
			.notNull()
			.default('in_progress'),
		startedAt: integer('started_at', { mode: 'timestamp_ms' }),
		finishedAt: integer('finished_at', { mode: 'timestamp_ms' }),
		currentPuzzleCardId: text('current_puzzle_card_id')
			.$type<UUID>()
			.references(() => puzzleCards.id, { onDelete: 'restrict' }),
		currentCardRevealedAt: integer('current_card_revealed_at', {
			mode: 'timestamp_ms'
		}),
		score: integer().notNull().default(0),
		scoreBreakdown: text('score_breakdown', {
			mode: 'json'
		}).$type<ScoreBreakdown>(),
		cardsPlaced: integer('cards_placed').notNull().default(0),
		mistakeCardCount: integer('mistake_card_count').notNull().default(0),
		durationMilliseconds: integer('duration_milliseconds'),
		createdAt: integer('created_at', { mode: 'timestamp_ms' })
			.notNull()
			.default(sql`(unixepoch() * 1000)`),
		updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
			.notNull()
			.default(sql`(unixepoch() * 1000)`)
	},
	table => [
		uniqueIndex('player_games_player_puzzle_key').on(
			table.playerId,
			table.puzzleId
		),
		index('player_games_player_finished_idx').on(
			table.playerId,
			table.finishedAt
		),
		index('player_games_puzzle_status_idx').on(table.puzzleId, table.status),
		check(
			'player_games_player_type_check',
			sql`${table.playerType} IN ('guest', 'account')`
		),
		check(
			'player_games_counts_nonnegative',
			sql`${table.cardsPlaced} >= 0 AND ${table.mistakeCardCount} >= 0`
		),
		check(
			'player_games_duration_nonnegative',
			sql`${table.durationMilliseconds} IS NULL OR ${table.durationMilliseconds} >= 0`
		),
		check(
			'player_games_status_timestamps_check',
			sql`(
				${table.status} = 'in_progress'
				AND ${table.finishedAt} IS NULL
				AND ${table.durationMilliseconds} IS NULL
			) OR (
				${table.status} = 'completed'
				AND ${table.startedAt} IS NOT NULL
				AND ${table.finishedAt} IS NOT NULL
				AND ${table.finishedAt} >= ${table.startedAt}
				AND ${table.durationMilliseconds} IS NOT NULL
				AND ${table.scoreBreakdown} IS NOT NULL
			)`
		)
	]
);

export const playerGameEvents = sqliteTable(
	'player_game_events',
	{
		id: text().$type<UUID>().primaryKey(),
		gameId: text('game_id')
			.$type<UUID>()
			.notNull()
			.references(() => playerGames.id, { onDelete: 'cascade' }),
		sequence: integer().notNull(),
		type: text('type', {
			enum: ['card_revealed', 'placement_attempted']
		}).notNull(),
		puzzleCardId: text('puzzle_card_id')
			.$type<UUID>()
			.notNull()
			.references(() => puzzleCards.id, { onDelete: 'restrict' }),
		attemptNumber: integer('attempt_number'),
		gapIndex: integer('gap_index'),
		correctGapIndex: integer('correct_gap_index'),
		isCorrect: integer('is_correct', { mode: 'boolean' }),
		elapsedMilliseconds: integer('elapsed_milliseconds'),
		scoreDelta: integer('score_delta').notNull().default(0),
		occurredAt: integer('occurred_at', { mode: 'timestamp_ms' }).notNull()
	},
	table => [
		uniqueIndex('player_game_events_game_sequence_key').on(
			table.gameId,
			table.sequence
		),
		uniqueIndex('player_game_events_reveal_once_key')
			.on(table.gameId, table.puzzleCardId)
			.where(sql`${table.type} = 'card_revealed'`),
		uniqueIndex('player_game_events_attempt_number_key')
			.on(table.gameId, table.puzzleCardId, table.attemptNumber)
			.where(sql`${table.type} = 'placement_attempted'`),
		index('player_game_events_card_idx').on(
			table.gameId,
			table.puzzleCardId,
			table.sequence
		),
		check(
			'player_game_events_payload_check',
			sql`(
				${table.type} = 'card_revealed'
				AND ${table.attemptNumber} IS NULL
				AND ${table.gapIndex} IS NULL
				AND ${table.correctGapIndex} IS NULL
				AND ${table.isCorrect} IS NULL
				AND ${table.elapsedMilliseconds} IS NULL
				AND ${table.scoreDelta} = 0
			) OR (
				${table.type} = 'placement_attempted'
				AND ${table.attemptNumber} IS NOT NULL
				AND ${table.attemptNumber} > 0
				AND ${table.gapIndex} IS NOT NULL
				AND ${table.gapIndex} >= 0
				AND ${table.isCorrect} IS NOT NULL
				AND ${table.elapsedMilliseconds} IS NOT NULL
				AND ${table.elapsedMilliseconds} >= 0
				AND (
					(${table.isCorrect} = 1 AND ${table.correctGapIndex} IS NULL)
					OR (${table.isCorrect} = 0 AND ${table.correctGapIndex} IS NOT NULL)
				)
			)`
		)
	]
);
