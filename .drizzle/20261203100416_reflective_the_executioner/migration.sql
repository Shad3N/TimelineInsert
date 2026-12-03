CREATE TABLE `cards` (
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
	`wikidata_item` text,
	`date_source` text,
	`wikipedia_title` text,
	`image_id` text,
	`retired_at` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	CONSTRAINT `fk_cards_image_id_images_id_fk` FOREIGN KEY (`image_id`) REFERENCES `images`(`id`)
);
--> statement-breakpoint
CREATE TABLE `images` (
	`id` text PRIMARY KEY,
	`data` blob NOT NULL,
	`author` text NOT NULL,
	`license` text NOT NULL,
	`source_url` text NOT NULL,
	`commons_file` text NOT NULL UNIQUE,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `cards_wikidata_key` ON `cards` (`wikidata_item`,`date_source`);