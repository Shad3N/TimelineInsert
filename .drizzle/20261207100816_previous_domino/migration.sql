CREATE TABLE `player_game_events` (
	`id` text PRIMARY KEY,
	`game_id` text NOT NULL,
	`sequence` integer NOT NULL,
	`type` text NOT NULL,
	`puzzle_card_id` text NOT NULL,
	`attempt_number` integer,
	`gap_index` integer,
	`correct_gap_index` integer,
	`is_correct` integer,
	`elapsed_milliseconds` integer,
	`score_delta` integer DEFAULT 0 NOT NULL,
	`occurred_at` integer NOT NULL,
	CONSTRAINT `fk_player_game_events_game_id_player_games_id_fk` FOREIGN KEY (`game_id`) REFERENCES `player_games`(`id`) ON DELETE CASCADE,
	CONSTRAINT `fk_player_game_events_puzzle_card_id_puzzle_cards_id_fk` FOREIGN KEY (`puzzle_card_id`) REFERENCES `puzzle_cards`(`id`) ON DELETE RESTRICT,
	CONSTRAINT "player_game_events_payload_check" CHECK((
				"type" = 'card_revealed'
				AND "attempt_number" IS NULL
				AND "gap_index" IS NULL
				AND "correct_gap_index" IS NULL
				AND "is_correct" IS NULL
				AND "elapsed_milliseconds" IS NULL
				AND "score_delta" = 0
			) OR (
				"type" = 'placement_attempted'
				AND "attempt_number" IS NOT NULL
				AND "attempt_number" > 0
				AND "gap_index" IS NOT NULL
				AND "gap_index" >= 0
				AND "is_correct" IS NOT NULL
				AND "elapsed_milliseconds" IS NOT NULL
				AND "elapsed_milliseconds" >= 0
				AND (
					("is_correct" = 1 AND "correct_gap_index" IS NULL)
					OR ("is_correct" = 0 AND "correct_gap_index" IS NOT NULL)
				)
			))
);
--> statement-breakpoint
CREATE TABLE `player_games` (
	`id` text PRIMARY KEY,
	`player_id` text,
	`player_type` text NOT NULL,
	`puzzle_id` text NOT NULL,
	`status` text DEFAULT 'in_progress' NOT NULL,
	`started_at` integer,
	`finished_at` integer,
	`current_puzzle_card_id` text,
	`current_card_revealed_at` integer,
	`score` integer DEFAULT 0 NOT NULL,
	`score_breakdown` text,
	`cards_placed` integer DEFAULT 0 NOT NULL,
	`mistake_card_count` integer DEFAULT 0 NOT NULL,
	`duration_milliseconds` integer,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	CONSTRAINT `fk_player_games_player_id_user_id_fk` FOREIGN KEY (`player_id`) REFERENCES `user`(`id`) ON DELETE SET NULL,
	CONSTRAINT `fk_player_games_puzzle_id_puzzles_id_fk` FOREIGN KEY (`puzzle_id`) REFERENCES `puzzles`(`id`) ON DELETE RESTRICT,
	CONSTRAINT `fk_player_games_current_puzzle_card_id_puzzle_cards_id_fk` FOREIGN KEY (`current_puzzle_card_id`) REFERENCES `puzzle_cards`(`id`) ON DELETE RESTRICT,
	CONSTRAINT "player_games_player_type_check" CHECK("player_type" IN ('guest', 'account')),
	CONSTRAINT "player_games_counts_nonnegative" CHECK("cards_placed" >= 0 AND "mistake_card_count" >= 0),
	CONSTRAINT "player_games_duration_nonnegative" CHECK("duration_milliseconds" IS NULL OR "duration_milliseconds" >= 0),
	CONSTRAINT "player_games_status_timestamps_check" CHECK((
				"status" = 'in_progress'
				AND "finished_at" IS NULL
				AND "duration_milliseconds" IS NULL
			) OR (
				"status" = 'completed'
				AND "started_at" IS NOT NULL
				AND "finished_at" IS NOT NULL
				AND "finished_at" >= "started_at"
				AND "duration_milliseconds" IS NOT NULL
				AND "score_breakdown" IS NOT NULL
			))
);
--> statement-breakpoint
CREATE TABLE `puzzle_cards` (
	`id` text PRIMARY KEY,
	`puzzle_id` text NOT NULL,
	`card_id` text NOT NULL,
	`position` integer NOT NULL,
	`role` text NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`summary` text,
	`year` integer NOT NULL,
	`month` integer,
	`day` integer,
	`precision` text NOT NULL,
	`approximate` integer NOT NULL,
	`image_id` text NOT NULL,
	`image_author` text NOT NULL,
	`image_license` text NOT NULL,
	`image_source_url` text NOT NULL,
	CONSTRAINT `fk_puzzle_cards_puzzle_id_puzzles_id_fk` FOREIGN KEY (`puzzle_id`) REFERENCES `puzzles`(`id`) ON DELETE CASCADE,
	CONSTRAINT `fk_puzzle_cards_card_id_cards_id_fk` FOREIGN KEY (`card_id`) REFERENCES `cards`(`id`) ON DELETE RESTRICT,
	CONSTRAINT `fk_puzzle_cards_image_id_images_id_fk` FOREIGN KEY (`image_id`) REFERENCES `images`(`id`) ON DELETE RESTRICT,
	CONSTRAINT "puzzle_cards_role_position_check" CHECK(("role" = 'anchor' AND "position" = 0) OR ("role" = 'hand' AND "position" > 0)),
	CONSTRAINT "puzzle_cards_precision_check" CHECK("precision" IN ('billion-years', 'hundred-million-years', 'ten-million-years', 'million-years', 'hundred-thousand-years', 'ten-thousand-years', 'millennium', 'century', 'decade', 'year', 'month', 'day'))
);
--> statement-breakpoint
CREATE TABLE `puzzles` (
	`id` text PRIMARY KEY,
	`kind` text NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`opens_at` integer NOT NULL,
	`closes_at` integer NOT NULL,
	`theme_id` text NOT NULL,
	`theme_label` text NOT NULL,
	`era` text NOT NULL,
	`year_only` integer DEFAULT false NOT NULL,
	`difficulty` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	CONSTRAINT "puzzles_kind_check" CHECK("kind" IN ('daily', 'weekly')),
	CONSTRAINT "puzzles_status_check" CHECK("status" IN ('draft', 'scheduled', 'published')),
	CONSTRAINT "puzzles_closes_after_opens" CHECK("closes_at" > "opens_at")
);
--> statement-breakpoint
CREATE UNIQUE INDEX `player_game_events_game_sequence_key` ON `player_game_events` (`game_id`,`sequence`);--> statement-breakpoint
CREATE UNIQUE INDEX `player_game_events_reveal_once_key` ON `player_game_events` (`game_id`,`puzzle_card_id`) WHERE "player_game_events"."type" = 'card_revealed';--> statement-breakpoint
CREATE UNIQUE INDEX `player_game_events_attempt_number_key` ON `player_game_events` (`game_id`,`puzzle_card_id`,`attempt_number`) WHERE "player_game_events"."type" = 'placement_attempted';--> statement-breakpoint
CREATE INDEX `player_game_events_card_idx` ON `player_game_events` (`game_id`,`puzzle_card_id`,`sequence`);--> statement-breakpoint
CREATE UNIQUE INDEX `player_games_player_puzzle_key` ON `player_games` (`player_id`,`puzzle_id`);--> statement-breakpoint
CREATE INDEX `player_games_player_finished_idx` ON `player_games` (`player_id`,`finished_at`);--> statement-breakpoint
CREATE INDEX `player_games_puzzle_status_idx` ON `player_games` (`puzzle_id`,`status`);--> statement-breakpoint
CREATE UNIQUE INDEX `puzzle_cards_puzzle_position_key` ON `puzzle_cards` (`puzzle_id`,`position`);--> statement-breakpoint
CREATE UNIQUE INDEX `puzzle_cards_puzzle_card_key` ON `puzzle_cards` (`puzzle_id`,`card_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `puzzle_cards_one_anchor_key` ON `puzzle_cards` (`puzzle_id`) WHERE "puzzle_cards"."role" = 'anchor';--> statement-breakpoint
CREATE INDEX `puzzle_cards_card_id_idx` ON `puzzle_cards` (`card_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `puzzles_kind_opens_at_key` ON `puzzles` (`kind`,`opens_at`);--> statement-breakpoint
CREATE INDEX `puzzles_status_opens_at_idx` ON `puzzles` (`status`,`opens_at`);