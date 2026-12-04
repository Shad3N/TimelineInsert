PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_cards` (
	`id` text PRIMARY KEY,
	`title` text NOT NULL,
	`description` text,
	`year` integer NOT NULL,
	`month` integer,
	`day` integer,
	`precision` text NOT NULL,
	`approximate` integer DEFAULT false NOT NULL,
	`area` text NOT NULL,
	`sitelinks` integer DEFAULT 0 NOT NULL,
	`wikidata_item` text NOT NULL,
	`date_source` text NOT NULL,
	`wikipedia_title` text,
	`image_id` text,
	`retired_at` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	CONSTRAINT `fk_cards_image_id_images_id_fk` FOREIGN KEY (`image_id`) REFERENCES `images`(`id`)
);
--> statement-breakpoint
INSERT INTO `__new_cards`(`id`, `title`, `description`, `year`, `month`, `day`, `precision`, `approximate`, `area`, `sitelinks`, `wikidata_item`, `date_source`, `wikipedia_title`, `image_id`, `retired_at`, `created_at`, `updated_at`) SELECT `id`, `title`, `description`, `year`, `month`, `day`, `precision`, `approximate`, `area`, `sitelinks`, `wikidata_item`, `date_source`, `wikipedia_title`, `image_id`, `retired_at`, `created_at`, `updated_at` FROM `cards`;--> statement-breakpoint
DROP TABLE `cards`;--> statement-breakpoint
ALTER TABLE `__new_cards` RENAME TO `cards`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX `cards_wikidata_key` ON `cards` (`wikidata_item`,`date_source`);